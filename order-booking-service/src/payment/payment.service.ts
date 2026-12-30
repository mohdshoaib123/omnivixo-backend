import { randomBytes } from 'node:crypto';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, isValidObjectId, Model } from 'mongoose';
import { PAYMENTS_VENDOR_FINANCE_CONNECTION as DB } from '../common/types/common.types.js';
import { GovernanceService } from '../governance/governance.service.js';
import { AuditLogService } from '../governance/audit-log.service.js';
import { VendorFinanceService } from '../vendor-finance/vendor-finance.service.js';
import { Transaction, TransactionDocument } from '../vendor-finance/schemas/transaction.schema.js';
import { Payment, PaymentDocument } from './schemas/payment.schema.js';
import { PaymentAttempt, PaymentAttemptDocument } from './schemas/payment-attempt.schema.js';
import { Refund, RefundDocument } from './schemas/refund.schema.js';
import { WebhookEvent, WebhookEventDocument } from './schemas/webhook-event.schema.js';
import { CreateRefundDto, PaymentCheckoutDto } from './dto/payments.dto.js';
import { PaymentsOrderClientService } from './payments-order-client.service.js';
import {
  decryptProviderRef,
  encryptProviderRef,
  verifyRazorpaySignature,
} from './payments-crypto.util.js';

type Headers = Record<string, string | string[] | undefined>;

@Injectable()
export class PaymentsService {
  constructor(
    @InjectConnection(DB) private readonly connection: Connection,
    @InjectModel(Payment.name, DB) private readonly payments: Model<PaymentDocument>,
    @InjectModel(PaymentAttempt.name, DB) private readonly attempts: Model<PaymentAttemptDocument>,
    @InjectModel(Refund.name, DB) private readonly refunds: Model<RefundDocument>,
    @InjectModel(WebhookEvent.name, DB) private readonly events: Model<WebhookEventDocument>,
    @InjectModel(Transaction.name, DB) private readonly transactions: Model<TransactionDocument>,
    private readonly orders: PaymentsOrderClientService,
    private readonly governance: GovernanceService,
    private readonly vendorFinance: VendorFinanceService,
    private readonly auditLog: AuditLogService,
    private readonly config: ConfigService,
  ) {}

  // ───── 1. Payment banana ─────
  async createPayment(dto: PaymentCheckoutDto, customerId: string, key: string, auth?: string) {
    if (!key.trim()) throw new BadRequestException('Idempotency-Key header is required');

    const old = await this.payments.findOne({ idempotencyKey: key.trim(), customerId });
    if (old) return this.response(old);

    const order = await this.getOwnOrder(dto.orderId, customerId, auth);
    if (['cancelled', 'delivered'].includes(order.status)) {
      throw new ConflictException('This order cannot be paid');
    }
    const paid = await this.payments.exists({
      orderId: order.id,
      status: { $in: ['captured', 'authorized', 'partially_refunded', 'refunded'] },
    });
    if (paid) throw new ConflictException('Order already paid');

    const methods = await this.enabledMethods(order.total.amount);
    if (dto.method !== 'cod' && dto.method !== 'razorpay') {
      throw new BadRequestException('Unsupported payment method');
    }
    if (!methods[dto.method]) throw new BadRequestException(`${dto.method} is not available`);

    const isCod = dto.method === 'cod';
    const paymentRef = this.makeRef('PAYM');
    const providerOrderId = isCod
      ? paymentRef
      : await this.createRazorpayOrder(order.total, paymentRef, order.id);

    const payment = await this.payments.create({
      paymentRef,
      orderId: order.id,
      customerId,
      amount: order.total,
      capturedAmount: 0,
      refundedAmount: 0,
      method: dto.method,
      provider: dto.method,
      status: isCod ? 'pending' : 'requires_action',
      idempotencyKey: key.trim(),
      providerOrderId,
      providerReferenceEncrypted: this.encrypt(providerOrderId),
      vendorSplits: (order.vendorSplits ?? []).map((v) => ({
        vendorId: v.vendorId,
        vendorName: v.vendorName,
        commissionBaseMinor: v.commissionBaseMinor,
        vendorFundedDiscountMinor: v.vendorFundedDiscountMinor ?? 0,
        commissionBasisPoints: v.commissionBasisPoints,
      })),
    });

    await this.attempts.create({
      paymentId: String(payment._id),
      attemptNumber: 1,
      provider: dto.method,
      status: isCod ? 'succeeded' : 'requires_action',
      providerReference: providerOrderId,
      idempotencyKey: key.trim(),
    });

    if (isCod) {
      await this.saveTransaction(payment, 'pending', paymentRef);
      await this.updateOrder(payment, true);
      return { ...this.response(payment), checkout: null };
    }

    return {
      ...this.response(payment),
      checkout: {
        gateway: 'razorpay',
        razorpayOrderId: providerOrderId,
        keyId: this.config.get<string>('RAZORPAY_KEY_ID') ?? null,
        amount: order.total.amount,
        currency: order.total.currency,
      },
    };
  }

  // ───── 2. Webhook ─────
  async processWebhook(provider: string, rawBody: Buffer, headers: Headers, body: any) {
    if (provider !== 'razorpay') throw new BadRequestException('Unsupported payment provider');

    const signature = String(headers['x-razorpay-signature'] ?? '');
    const secret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') ?? '';
    if (!verifyRazorpaySignature(rawBody, signature, secret)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    const data = body?.payload?.payment?.entity;
    const eventId = String(headers['x-razorpay-event-id'] || `${body?.event}:${data?.id ?? ''}`);

    let event;
    try {
      event = await this.events.create({
        provider,
        eventId,
        eventType: String(body?.event ?? ''),
        status: 'processed',
      });
    } catch (err: any) {
      if (err?.code === 11000) return { received: true, duplicate: true };
      throw err;
    }

    try {
      const payment = data?.order_id
        ? await this.payments.findOne({ provider, providerOrderId: data.order_id })
        : null;

      if (!payment || ['captured', 'partially_refunded', 'refunded'].includes(payment.status)) {
        return { received: true, ignored: true };
      }

      if (body.event === 'payment.captured') await this.onSuccess(payment, data.id);
      if (body.event === 'payment.failed') await this.onFailure(payment, data);

      return { received: true, eventId };
    } catch (err) {
      await this.events.deleteOne({ _id: event._id }); // retry ho sake
      throw err;
    }
  }

  // ───── 3. Refund ─────
  async refundPayment(
    paymentId: string,
    dto: CreateRefundDto,
    key: string,
    actor: { sub: string; email?: string; ip?: string },
  ) {
    if (!key.trim()) throw new BadRequestException('Idempotency-Key header is required');
    if (!isValidObjectId(paymentId)) throw new BadRequestException('Invalid payment ID');

    const old = await this.refunds.findOne({ idempotencyKey: key.trim() });
    if (old) return this.refundResponse(old);

    const payment = await this.payments.findById(paymentId);
    if (!payment) throw new NotFoundException('Payment not found');
    if (!['captured', 'partially_refunded'].includes(payment.status)) {
      throw new ConflictException('Payment cannot be refunded');
    }
    if (payment.provider !== 'razorpay' && payment.provider !== 'cod') {
      throw new BadRequestException('Unsupported payment provider');
    }

    const max = payment.capturedAmount - payment.refundedAmount;
    const amount = dto.amount ?? max;
    if (amount <= 0 || amount > max) {
      throw new BadRequestException(`Refund amount must be between 1 and ${max}`);
    }

    const refundRef = this.makeRef('RFD');
    const gatewayRef =
      payment.provider === 'cod'
        ? refundRef
        : await this.createRazorpayRefund(payment, amount, refundRef);
    const money = { amount, currency: payment.amount.currency };

    let refund!: RefundDocument;
    const session = await this.connection.startSession();
    try {
      await session.withTransaction(async () => {
        [refund] = await this.refunds.create(
          [
            {
              refundRef,
              paymentId: String(payment._id),
              orderId: payment.orderId,
              returnRequestId: dto.returnRequestId ?? null,
              amount: money,
              reason: dto.reason,
              status: 'succeeded',
              idempotencyKey: key.trim(),
              providerReference: gatewayRef,
              initiatedBy: actor.sub,
            },
          ],
          { session },
        );

        payment.refundedAmount += amount;
        payment.status =
          payment.refundedAmount >= payment.capturedAmount ? 'refunded' : 'partially_refunded';
        await payment.save({ session });

        await this.transactions.create(
          [this.transactionData(payment, 'refund', 'success', gatewayRef, money)],
          { session },
        );
      });
    } finally {
      await session.endSession();
    }

    await this.updateOrder(payment);
    await this.auditLog.record({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'Update',
      module: 'Payments',
      targetType: 'Payment',
      targetId: String(payment._id),
      severity: 'Warning',
      details: `Initiated ${amount} minor-unit refund (${refundRef})`,
      ipAddress: actor.ip,
      metadata: { refundRef, orderId: payment.orderId, amountMinor: amount, reason: dto.reason },
    });

    return { ...this.refundResponse(refund), paymentStatus: payment.status };
  }

  // ───── 4. Payment methods ─────
  async getPaymentMethods(orderId: string, customerId: string, auth?: string) {
    const order = await this.getOwnOrder(orderId, customerId, auth);
    const enabled = await this.enabledMethods(order.total.amount);

    return {
      orderId: order.id,
      total: order.total,
      methods: [
        { id: 'razorpay', label: 'UPI / Cards / NetBanking (Razorpay)', enabled: enabled.razorpay },
        { id: 'cod', label: 'Cash on Delivery', enabled: enabled.cod },
      ],
    };
  }

  // ───── Helpers ─────
  private async getOwnOrder(orderId: string, customerId: string, auth?: string) {
    const order = await this.orders.getOrderForPayment(orderId, auth);
    if (order.customerId !== customerId) throw new ForbiddenException('You do not own this order');
    return order;
  }

  private async enabledMethods(amount: number) {
    const g = (await this.governance.getSettings()).gatewaySettings as {
      razorpayEnabled: boolean;
      codEnabled: boolean;
    };
    const codLimit = Number(this.config.get('MAX_COD_AMOUNT_MINOR') ?? 5000000);

    return {
      razorpay: Boolean(g.razorpayEnabled),
      cod: Boolean(g.codEnabled) && amount <= codLimit,
    };
  }

  private async razorpay(path: string, body: object): Promise<string> {
    const id = this.config.get<string>('RAZORPAY_KEY_ID');
    const secret = this.config.get<string>('RAZORPAY_KEY_SECRET');
    if (!id || !secret) throw new BadGatewayException('Razorpay is not configured');

    const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.id) {
      throw new BadGatewayException(data?.error?.description || 'Razorpay request failed');
    }
    return data.id;
  }

  private async createRazorpayOrder(
    total: { amount: number; currency: string },
    receipt: string,
    orderId: string,
  ) {
    const hasKeys =
      this.config.get('RAZORPAY_KEY_ID') && this.config.get('RAZORPAY_KEY_SECRET');
    if (!hasKeys && this.isMock()) return `order_mock_${randomBytes(6).toString('hex')}`;

    return this.razorpay('orders', {
      amount: total.amount,
      currency: total.currency,
      receipt,
      notes: { orderId },
    });
  }

  private async createRazorpayRefund(payment: PaymentDocument, amount: number, refundRef: string) {
    if (this.isMock()) return `rfd_mock_${randomBytes(6).toString('hex')}`;

    const paymentId =
      decryptProviderRef(payment.providerReferenceEncrypted, this.secret()) ||
      payment.providerOrderId ||
      '';
    return this.razorpay(`payments/${encodeURIComponent(paymentId)}/refund`, {
      amount,
      notes: { refundRef },
    });
  }

  private async onSuccess(payment: PaymentDocument, razorpayPaymentId: string) {
    payment.status = 'captured';
    payment.capturedAmount = payment.amount.amount;
    payment.providerReferenceEncrypted = this.encrypt(razorpayPaymentId);
    await payment.save();

    await this.saveTransaction(payment, 'success', razorpayPaymentId);
    await this.updateOrder(payment, true);

    for (const split of payment.vendorSplits ?? []) {
      await this.vendorFinance.recordOrderEarning({
        vendorId: split.vendorId,
        vendorName: split.vendorName,
        orderId: payment.orderId,
        commissionBaseMinor: split.commissionBaseMinor,
        vendorFundedDiscountMinor: split.vendorFundedDiscountMinor,
        commissionBasisPoints: split.commissionBasisPoints,
        currency: payment.amount.currency,
      });
    }
  }

  private async onFailure(payment: PaymentDocument, data: any) {
    payment.status = 'failed';
    payment.failureCode = data.error_code ?? null;
    payment.failureMessage = data.error_description ?? null;
    await payment.save();

    await this.saveTransaction(payment, 'failed', data.id);
    await this.updateOrder(payment, false);
  }

  private transactionData(
    payment: PaymentDocument,
    type: 'payment' | 'refund',
    status: 'pending' | 'success' | 'failed',
    providerReference: string,
    amount = payment.amount,
  ) {
    return {
      transactionRef: this.makeRef('TXN'),
      paymentId: String(payment._id),
      orderId: payment.orderId,
      partyId: payment.customerId,
      partyName: payment.customerId,
      partyType: 'customer' as const,
      type,
      amount,
      commissionAmount: { amount: 0, currency: amount.currency },
      method: payment.provider,
      status,
      providerReference,
    };
  }

  private saveTransaction(
    payment: PaymentDocument,
    status: 'pending' | 'success' | 'failed',
    reference: string,
  ) {
    return this.transactions.create(this.transactionData(payment, 'payment', status, reference));
  }

  private updateOrder(payment: PaymentDocument, confirmOrder?: boolean) {
    return this.orders.notifyOrderPaymentUpdated(payment.orderId, {
      paymentId: String(payment._id),
      paymentMethod: payment.provider,
      paymentStatus: payment.status,
      confirmOrder,
    });
  }

  private response(p: PaymentDocument) {
    return {
      paymentId: String(p._id),
      paymentRef: p.paymentRef,
      orderId: p.orderId,
      method: p.method,
      status: p.status,
      amount: p.amount,
      providerOrderId: p.providerOrderId ?? null,
    };
  }

  private refundResponse(r: RefundDocument) {
    return {
      id: String(r._id),
      refundRef: r.refundRef,
      paymentId: r.paymentId,
      orderId: r.orderId,
      amount: r.amount,
      status: r.status,
    };
  }

  private isMock() {
    return this.config.get<string>('PAYMENT_SANDBOX_MOCK') === 'true';
  }

  private encrypt(value: string) {
    return encryptProviderRef(value, this.secret());
  }

  private secret() {
    return (
      this.config.get<string>('PAYMENT_ENCRYPTION_KEY') ||
      this.config.getOrThrow<string>('JWT_ACCESS_SECRET')
    );
  }

  private makeRef(prefix: string) {
    return `${prefix}${Date.now().toString().slice(-6)}${randomBytes(2).toString('hex').toUpperCase()}`;
  }
}
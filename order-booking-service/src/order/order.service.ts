import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'crypto';
import { Model } from 'mongoose';
import { DATABASES } from '@app/persistence';
import { CheckoutClient } from './checkout.client';
import { CreateOrderDto, ListOrdersDto } from './order.dto';
import { OrderEvents } from './order-events.service';
import {
  canCancelOrder,
  canReturnOrder,
  DELIVERY_ESTIMATE_DAYS,
  IN_PROGRESS_STATUSES,
} from './order-rules';
import { Order } from './schemas/order.schema';

const ONE_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name, DATABASES.orders)
    private readonly orders: Model<Order>,
    private readonly checkout: CheckoutClient,
    private readonly events: OrderEvents,
  ) {}

  async create(customerId: string, idempotencyKey: string, dto: CreateOrderDto) {
    // Same request dobara aayi to wahi order wapas do
    const old = await this.orders.findOne({ customerId, idempotencyKey }).lean();
    if (old) {
      if (String(old.checkoutSessionId) !== dto.checkoutSessionId) {
        throw new ConflictException('Idempotency-Key already used');
      }
      return this.toView(old);
    }

    // Quote lao aur check karo
    const quote = await this.checkout.getQuote(dto.checkoutSessionId, customerId);
    if (quote.customerId !== customerId) {
      throw new NotFoundException('Checkout session not found');
    }
    if (quote.status !== 'open' || new Date(quote.expiresAt).getTime() <= Date.now()) {
      throw new ConflictException('Checkout expired or already used');
    }
    if (!quote.items.length) {
      throw new BadRequestException('Checkout has no items');
    }

    // Order save karo
    const now = new Date();
    const day = now.toISOString().slice(0, 10).replace(/-/g, '');

    const order = await this.orders
      .create({
        orderNumber: `${process.env.ORDER_NUMBER_PREFIX ?? 'OMV'}-${day}-${randomBytes(4).toString('hex').toUpperCase()}`,
        trackingToken: randomBytes(24).toString('hex'),
        customerId,
        checkoutSessionId: quote.id,
        idempotencyKey,
        items: quote.items,
        addressSnapshot: quote.addressSnapshot,
        priceBreakdown: quote.priceBreakdown,
        currency: quote.currency,
        paymentMethod: dto.paymentMethod,
        statusHistory: [{ status: 'placed', at: now, actorId: customerId }],
        estimatedDeliveryFrom: new Date(now.getTime() + DELIVERY_ESTIMATE_DAYS.min * ONE_DAY),
        estimatedDeliveryTo: new Date(now.getTime() + DELIVERY_ESTIMATE_DAYS.max * ONE_DAY),
      })
      .catch((error) => {
        if (error.code === 11000) {
          throw new ConflictException('Order already placed, please retry');
        }
        throw error;
      });

    // Dusri services ko batao
    await this.checkout.markConsumed(quote.id, String(order._id));
    this.events.publish('order.created', {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      customerId,
      paymentMethod: order.paymentMethod,
      total: order.priceBreakdown.total,
      currency: order.currency,
      items: order.items.map((i) => ({
        variantId: String(i.variantId),
        vendorId: String(i.vendorId),
        quantity: i.quantity,
      })),
    });

    return this.toView(order.toObject());
  }

  async list(customerId: string, query: ListOrdersDto) {
    const status =
      query.tab === 'in-progress' ? { $in: IN_PROGRESS_STATUSES }
      : query.tab === 'delivered' || query.tab === 'cancelled' ? query.tab
      : undefined;
    const filter = { customerId, ...(status && { status }) };

    const [rows, total] = await Promise.all([
      this.orders
        .find(filter)
        .select('-statusHistory -addressSnapshot -trackingToken')
        .sort({ createdAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      this.orders.countDocuments(filter),
    ]);

    return {
      items: rows.map((o) => this.toView(o)),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async getOwn(customerId: string, orderId: string) {
    const order = await this.orders.findOne({ _id: orderId, customerId }).lean();
    if (!order) throw new NotFoundException('Order not found');
    return this.toView(order);
  }

  // Public: sirf safe data bhejo
  async track(trackingToken: string) {
    const order = await this.orders.findOne({ trackingToken }).lean();
    if (!order) throw new NotFoundException('Tracking link not found');

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      placedAt: order.createdAt,
      estimatedDeliveryFrom: order.estimatedDeliveryFrom,
      estimatedDeliveryTo: order.estimatedDeliveryTo,
      deliveredAt: order.deliveredAt,
      deliveryCity: order.addressSnapshot.city,
      deliveryRegion: order.addressSnapshot.region,
      timeline: order.statusHistory.map(({ status, at }) => ({ status, at })),
      items: order.items.map(({ name, imageUrl, quantity }) => ({ name, imageUrl, quantity })),
    };
  }

  // Frontend ko bhejne wala format
  private toView(order: any) {
    const { _id, __v, idempotencyKey, checkoutSessionId, customerId, ...data } = order;
    return {
      id: _id,
      ...data,
      total: order.priceBreakdown.total,
      itemCount: order.items.reduce((sum: number, i: any) => sum + i.quantity, 0),
      canCancel: canCancelOrder(order),
      canReturn: canReturnOrder(order),
    };
  }
}
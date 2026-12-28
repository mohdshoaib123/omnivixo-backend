import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import {
  Money,
  PaginatedResult,
  PAYMENTS_VENDOR_FINANCE_CONNECTION,
} from '../common/types/common.types.js';
import { VendorsService } from '../vendors/vendors.service.js';
import {
  Transaction,
  TransactionDocument,
} from './schemas/transaction.schema.js';
import {
  VendorEarning,
  VendorEarningDocument,
} from './schemas/vendor-earning.schema.js';
import {
  PayoutRequest,
  PayoutRequestDocument,
} from './schemas/payout-request.schema.js';
import {
  AdminTransactionsQueryDto,
  RequestPayoutDto,
  VendorEarningsQueryDto,
} from './dto/vendor-finance.dto.js';

export function roundHalfUp(numerator: number, denominator: number): number {
  if (numerator <= 0) return 0;
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

@Injectable()
export class VendorFinanceService {
  constructor(
    @InjectConnection(PAYMENTS_VENDOR_FINANCE_CONNECTION)
    private readonly connection: Connection,
    @InjectModel(Transaction.name, PAYMENTS_VENDOR_FINANCE_CONNECTION)
    private readonly transactionModel: Model<TransactionDocument>,
    @InjectModel(VendorEarning.name, PAYMENTS_VENDOR_FINANCE_CONNECTION)
    private readonly earningModel: Model<VendorEarningDocument>,
    @InjectModel(PayoutRequest.name, PAYMENTS_VENDOR_FINANCE_CONNECTION)
    private readonly payoutModel: Model<PayoutRequestDocument>,
    private readonly vendorsService: VendorsService,
    private readonly config: ConfigService,
  ) {}

  async recordOrderEarning(input: {
    vendorId: string;
    vendorName: string;
    orderId: string;
    commissionBaseMinor: number;
    vendorFundedDiscountMinor?: number;
    commissionBasisPoints: number;
    currency?: string;
    markAvailable?: boolean;
  }) {
    const currency = input.currency ?? 'INR';
    const discountMinor = input.vendorFundedDiscountMinor ?? 0;
    const commissionMinor = roundHalfUp(
      input.commissionBaseMinor * input.commissionBasisPoints,
      10000,
    );
    const netMinor = Math.max(
      0,
      input.commissionBaseMinor - commissionMinor - discountMinor,
    );

    const earning = await this.earningModel.findOneAndUpdate(
      { vendorId: input.vendorId, orderId: input.orderId },
      {
        $setOnInsert: {
          vendorId: input.vendorId,
          orderId: input.orderId,
          grossAmount: { amount: input.commissionBaseMinor, currency },
          vendorFundedDiscount: { amount: discountMinor, currency },
          commissionBasisPoints: input.commissionBasisPoints,
          commissionAmount: { amount: commissionMinor, currency },
          netAmount: { amount: netMinor, currency },
          status: input.markAvailable ? 'available' : 'pending',
        },
      },
      { upsert: true, new: true },
    );

    await this.transactionModel.create({
      transactionRef: this.generateRef('TXN'),
      orderId: input.orderId,
      partyId: input.vendorId,
      partyName: input.vendorName,
      partyType: 'vendor',
      type: 'commission',
      amount: { amount: netMinor, currency },
      commissionAmount: { amount: commissionMinor, currency },
      method: 'ledger',
      status: 'success',
    });

    return earning;
  }

  async getVendorEarnings(userId: string, query: VendorEarningsQueryDto) {
    const vendor = await this.vendorsService.findActiveProfileByUserId(userId);
    if (!vendor) {
      throw new ForbiddenException('Active vendor profile not found');
    }

    const vendorId = String(vendor._id);
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const filter: Record<string, any> = { vendorId };

    if (query.status) filter.status = query.status;

    const dateFilter = this.buildPeriodDateFilter(
      query.period,
      query.from,
      query.to,
    );
    if (dateFilter) filter.createdAt = dateFilter;

    const [docs, total, allSummaryAgg, balanceAgg] = await Promise.all([
      this.earningModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.earningModel.countDocuments(filter),
      this.earningModel.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            gross: { $sum: '$grossAmount.amount' },
            commission: { $sum: '$commissionAmount.amount' },
            net: { $sum: '$netAmount.amount' },
          },
        },
      ]),
      this.earningModel.aggregate([
        { $match: { vendorId } },
        { $group: { _id: '$status', total: { $sum: '$netAmount.amount' } } },
      ]),
    ]);

    const periodTotals = allSummaryAgg[0] ?? {
      gross: 0,
      commission: 0,
      net: 0,
    };

    const byStatus: Record<string, number> = {
      pending: 0,
      available: 0,
      settled: 0,
    };
    for (const row of balanceAgg) {
      if (row._id in byStatus) byStatus[row._id] = row.total;
    }

    return {
      period: query.period ?? '30d',
      summary: {
        grossAmount: { amount: periodTotals.gross, currency: 'INR' } as Money,
        commissionAmount: {
          amount: periodTotals.commission,
          currency: 'INR',
        } as Money,
        netAmount: { amount: periodTotals.net, currency: 'INR' } as Money,
        availableBalance: {
          amount: byStatus.available,
          currency: 'INR',
        } as Money,
        pendingBalance: {
          amount: byStatus.pending,
          currency: 'INR',
        } as Money,
        settledAmount: {
          amount: byStatus.settled,
          currency: 'INR',
        } as Money,
      },
      items: docs.map((e) => ({
        id: String(e._id),
        orderId: e.orderId,
        grossAmount: e.grossAmount,
        commissionBasisPoints: e.commissionBasisPoints,
        commissionAmount: e.commissionAmount,
        netAmount: e.netAmount,
        status: e.status,
        settlementId: e.settlementId ?? null,
        createdAt: e.createdAt,
      })),
      page,
      limit,
      total,
    };
  }

  async requestPayout(
    userId: string,
    dto: RequestPayoutDto,
    idempotencyKey?: string,
  ) {
    const vendor = await this.vendorsService.findActiveProfileByUserId(userId);
    if (!vendor) {
      throw new ForbiddenException('Active vendor profile not found');
    }

    const vendorId = String(vendor._id);

    if (idempotencyKey) {
      const existing = await this.payoutModel
        .findOne({ vendorId, idempotencyKey })
        .lean();
      if (existing) {
        return {
          id: String(existing._id),
          payoutRef: existing.payoutRef,
          amount: existing.amount,
          status: existing.status,
          requestedAt: existing.requestedAt,
        };
      }
    }

    const minThresholdMinor = Number(
      this.config.get('MIN_PAYOUT_THRESHOLD_MINOR') ?? 200000,
    );

    const session = await this.connection.startSession();
    try {
      let createdPayout: PayoutRequestDocument | null = null;

      await session.withTransaction(async () => {
        const availableEarnings = await this.earningModel
          .find({ vendorId, status: 'available' })
          .sort({ createdAt: 1 })
          .session(session);

        const totalAvailable = availableEarnings.reduce(
          (sum, e) => sum + e.netAmount.amount,
          0,
        );

        if (totalAvailable < minThresholdMinor) {
          throw new BadRequestException(
            `Available balance must be at least ${minThresholdMinor} minor units to request a payout`,
          );
        }

        const targetAmount = dto.amount ?? totalAvailable;
        if (targetAmount < minThresholdMinor) {
          throw new BadRequestException(
            `Minimum payout amount is ${minThresholdMinor} minor units`,
          );
        }
        if (targetAmount > totalAvailable) {
          throw new BadRequestException('Requested amount exceeds available balance');
        }

        const selectedIds: string[] = [];
        let accumulated = 0;
        for (const e of availableEarnings) {
          if (dto.amount !== undefined && accumulated >= targetAmount) break;
          selectedIds.push(String(e._id));
          accumulated += e.netAmount.amount;
        }

        const payoutRef = this.generateRef('PAY');
        const [payout] = await this.payoutModel.create(
          [
            {
              payoutRef,
              vendorId,
              earningIds: selectedIds,
              amount: { amount: accumulated, currency: 'INR' },
              status: 'requested',
              ...(idempotencyKey ? { idempotencyKey } : {}),
              bankAccountRef: dto.bankAccountRef ?? null,
              requestedAt: new Date(),
            },
          ],
          { session },
        );

        await this.earningModel.updateMany(
          { _id: { $in: selectedIds }, status: 'available' },
          { $set: { status: 'settled', settlementId: String(payout._id) } },
          { session },
        );

        await this.transactionModel.create(
          [
            {
              transactionRef: this.generateRef('TXN'),
              partyId: vendorId,
              partyName: vendor.businessName,
              partyType: 'vendor',
              type: 'payout',
              amount: { amount: accumulated, currency: 'INR' },
              commissionAmount: { amount: 0, currency: 'INR' },
              method: 'bank_transfer',
              status: 'pending',
              providerReference: payoutRef,
            },
          ],
          { session },
        );

        createdPayout = payout;
      });

      return {
        id: String(createdPayout!._id),
        payoutRef: createdPayout!.payoutRef,
        amount: createdPayout!.amount,
        status: createdPayout!.status,
        requestedAt: createdPayout!.requestedAt,
      };
    } finally {
      await session.endSession();
    }
  }

  async getAdminTransactions(
    query: AdminTransactionsQueryDto,
  ): Promise<PaginatedResult<any> & { kpis: Record<string, Money> }> {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const filter: Record<string, any> = {};

    if (query.q) {
      filter.$or = [
        { transactionRef: { $regex: query.q, $options: 'i' } },
        { partyName: { $regex: query.q, $options: 'i' } },
        { method: { $regex: query.q, $options: 'i' } },
      ];
    }
    if (query.type) filter.type = query.type;
    if (query.status) filter.status = query.status;

    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = new Date(query.from);
      if (query.to) filter.createdAt.$lte = new Date(query.to);
    }

    const [docs, total, totalsAgg] = await Promise.all([
      this.transactionModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.transactionModel.countDocuments(filter),
      this.transactionModel.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$type',
            amount: { $sum: '$amount.amount' },
            commission: { $sum: '$commissionAmount.amount' },
          },
        },
      ]),
    ]);

    let totalVolume = 0;
    let totalCommission = 0;
    let totalPayouts = 0;
    let totalRefunds = 0;

    for (const row of totalsAgg) {
      totalVolume += row.amount;
      totalCommission += row.commission;
      if (row._id === 'payout') totalPayouts += row.amount;
      if (row._id === 'refund') totalRefunds += row.amount;
    }

    return {
      items: docs.map((t) => ({
        id: String(t._id),
        transactionRef: t.transactionRef,
        date: t.createdAt,
        party: t.partyName,
        partyType: t.partyType,
        type: t.type,
        amount: t.amount,
        commission: t.commissionAmount,
        method: t.method,
        status: t.status,
      })),
      page,
      limit,
      total,
      kpis: {
        totalVolume: { amount: totalVolume, currency: 'INR' },
        totalCommission: { amount: totalCommission, currency: 'INR' },
        totalPayouts: { amount: totalPayouts, currency: 'INR' },
        totalRefunds: { amount: totalRefunds, currency: 'INR' },
      },
    };
  }

  async getDashboardSummary(range = '30d') {
    const dateFilter = this.buildPeriodDateFilter(range);
    const match: Record<string, any> = { status: 'success' };
    if (dateFilter) match.createdAt = dateFilter;

    const agg = await this.transactionModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount.amount' },
          totalCommission: { $sum: '$commissionAmount.amount' },
        },
      },
    ]);

    const row = agg[0] ?? { totalRevenue: 0, totalCommission: 0 };
    return {
      totalRevenue: { amount: row.totalRevenue, currency: 'INR' } as Money,
      totalCommission: { amount: row.totalCommission, currency: 'INR' } as Money,
    };
  }

  private buildPeriodDateFilter(
    period?: string,
    from?: string,
    to?: string,
  ): Record<string, Date> | null {
    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range.$gte = new Date(from);
      if (to) range.$lte = new Date(to);
      return range;
    }

    if (!period || period === 'all') return null;

    const daysMap: Record<string, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      '1y': 365,
    };
    const days = daysMap[period];
    if (!days) return null;

    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return { $gte: since };
  }

  private generateRef(prefix: string): string {
    return `${prefix}${Date.now().toString().slice(-6)}${randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
  }
}
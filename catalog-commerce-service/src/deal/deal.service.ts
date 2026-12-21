import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Deal, DiscountType } from './schema/deal.schema.js';
import { AdminDealsDto, CreateDealDto, DealsDto, UpdateDealDto } from './dto/deal.dto.js';


const PRODUCTS_PER_DEAL = 12;

// Price after discount, never below 0
export function applyDiscount(price: number, type: DiscountType, value: number): number {
  const discount = type === 'percent' ? Math.round((price * value) / 100) : value;
  return Math.max(price - discount, 0);
}

export interface AppliedDeal {
  dealId: string;
  dealPrice: number;
  discountType: DiscountType;
  discountValue: number;
}

@Injectable()
export class DealsService {
  constructor(
    @InjectModel(Deal.name)
    private readonly Deal: Model<Deal>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  // ---------- Public ----------

  // Live deals with their products
  async getLiveDeals(query: DealsDto) {
    const filter = this.liveFilter();
    if (query.kind) filter.kind = query.kind;
    if (query.category) filter.categoryId = query.category;
    if (query.brand) filter.brandId = query.brand;

    const skip = (query.page - 1) * query.limit;

    const [deals, total] = await Promise.all([
      this.Deal.find(filter).sort({ endsAt: 1 }).skip(skip).limit(query.limit).lean(),
      this.Deal.countDocuments(filter),
    ]);

    const items = await Promise.all(deals.map((deal) => this.withProducts(deal)));
    return { items, page: query.page, limit: query.limit, total };
  }

  // One live deal (404 if not live)
  async getLiveDeal(dealId: string) {
    const deal = await this.Deal.findOne({ _id: dealId, ...this.liveFilter() }).lean();
    if (!deal) {
      throw new NotFoundException('Deal not found or not live');
    }
    return this.withProducts(deal);
  }

  // ---------- Admin ----------

  async getAllDeals(query: AdminDealsDto) {
    const filter: Record<string, any> = {};
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      this.Deal.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      this.Deal.countDocuments(filter),
    ]);

    return { items, page: query.page, limit: query.limit, total };
  }

  async getDeal(dealId: string) {
    const deal = await this.Deal.findById(dealId).lean();
    if (!deal) {
      throw new NotFoundException('Deal not found');
    }
    return deal;
  }

  async createDeal(dto: CreateDealDto) {
    this.assertValid(dto);
    return this.Deal.create(dto);
  }

  async updateDeal(dealId: string, dto: UpdateDealDto) {
    const existing = await this.getDeal(dealId);

    // Check the deal as it will look after the change
    this.assertValid({ ...existing, ...dto } as any);

    return this.Deal.findByIdAndUpdate(dealId, dto, { new: true }).lean();
  }

  // "Delete" = switch off, data stays for reports
  async deactivateDeal(dealId: string): Promise<void> {
    const result = await this.Deal.updateOne({ _id: dealId }, { status: 'inactive' });
    if (result.matchedCount === 0) {
      throw new NotFoundException('Deal not found');
    }
  }

  // ---------- For checkout ----------

  // Returns Map: productId -> best live deal (lowest final price wins)
  async applyDealPrices(
    items: { productId: string; price: number }[],
  ): Promise<Map<string, AppliedDeal>> {
    const result = new Map<string, AppliedDeal>();
    if (items.length === 0) return result;

    const liveDeals = await this.Deal.find(this.liveFilter()).lean();
    if (liveDeals.length === 0) return result;

    // Category and brand of each product, needed to match deals
    const products = await this.connection
      .collection('products')
      .find(
        { _id: { $in: items.map((item) => new Types.ObjectId(item.productId)) } },
        { projection: { categoryId: 1, brandId: 1 } },
      )
      .toArray();

    const productById = new Map(products.map((p) => [String(p._id), p]));

    for (const item of items) {
      const product = productById.get(item.productId);
      if (!product) continue;

      let best: AppliedDeal | null = null;

      for (const deal of liveDeals) {
        if (!this.dealCoversProduct(deal, product)) continue;

        const dealPrice = applyDiscount(item.price, deal.discountType, deal.discountValue);

        if (!best || dealPrice < best.dealPrice) {
          best = {
            dealId: String(deal._id),
            dealPrice,
            discountType: deal.discountType,
            discountValue: deal.discountValue,
          };
        }
      }

      if (best) result.set(item.productId, best);
    }

    return result;
  }

  // ---------- Helpers ----------

  // Deals that are live right now
  private liveFilter(now = new Date()): Record<string, any> {
    return {
      status: 'active',
      startsAt: { $lte: now },
      endsAt: { $gt: now },
    };
  }

  // Rules that one field alone can not check
  private assertValid(deal: {
    productIds?: unknown[];
    categoryId?: unknown;
    brandId?: unknown;
    discountType: string;
    discountValue: number;
    startsAt: Date;
    endsAt: Date;
  }): void {
    if (!(new Date(deal.endsAt) > new Date(deal.startsAt))) {
      throw new BadRequestException('endsAt must be after startsAt');
    }

    const hasProducts = (deal.productIds?.length ?? 0) > 0;
    if (!hasProducts && !deal.categoryId && !deal.brandId) {
      throw new BadRequestException('Give productIds, categoryId or brandId');
    }

    if (deal.discountType === 'percent' && deal.discountValue > 90) {
      throw new BadRequestException('Percent discount can not be more than 90');
    }
  }

  // Does this deal include this product?
  private dealCoversProduct(
    deal: Deal,
    product: { _id: unknown; categoryId?: unknown; brandId?: unknown },
  ): boolean {
    if (deal.productIds.length > 0) {
      return deal.productIds.some((id) => String(id) === String(product._id));
    }
    if (deal.categoryId && String(deal.categoryId) !== String(product.categoryId)) {
      return false;
    }
    if (deal.brandId && String(deal.brandId) !== String(product.brandId)) {
      return false;
    }
    return true;
  }

  // Attach the deal's products (normal price + deal price)
  private async withProducts(deal: Deal & { _id: Types.ObjectId }) {
    const productFilter: Record<string, any> = { status: 'active' };

    if (deal.productIds.length > 0) {
      productFilter._id = { $in: deal.productIds };
    } else {
      if (deal.categoryId) productFilter.categoryId = deal.categoryId;
      if (deal.brandId) productFilter.brandId = deal.brandId;
    }

    const products = await this.connection
      .collection('products')
      .find(productFilter)
      .limit(PRODUCTS_PER_DEAL)
      .toArray();

    const prices = await this.lowestPrices(products.map((p) => p._id));

    // Products without an active variant price are skipped
    const cards = products
      .filter((product) => prices.has(String(product._id)))
      .map((product) => {
        const price = prices.get(String(product._id))!;
        return {
          id: product._id,
          name: product.name,
          images: product.images ?? [],
          price,
          dealPrice: applyDiscount(price, deal.discountType, deal.discountValue),
        };
      });

    return { ...deal, products: cards };
  }

  // Map: productId -> lowest active variant price
  private async lowestPrices(productIds: Types.ObjectId[]): Promise<Map<string, number>> {
    if (productIds.length === 0) return new Map();

    const rows = await this.connection
      .collection('product_variants')
      .aggregate<{ _id: Types.ObjectId; price: number }>([
        { $match: { productId: { $in: productIds }, status: 'active' } },
        { $group: { _id: '$productId', price: { $min: '$price' } } },
      ])
      .toArray();

    return new Map(rows.map((row) => [String(row._id), row.price]));
  }
}
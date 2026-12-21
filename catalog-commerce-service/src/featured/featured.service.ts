import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductVariant } from '../product/schema/product.schema.js';
import { Shop } from '../shop/schema/shop.schema.js';
import { LocalService } from '../local-services/schema/local-service.schema.js';
import { FeaturedDto, FeaturedType } from './dto/featured.dto.js';
import { isAvailableToday } from '../local-services/utils/service-hours.util.js';
import { isOpenNow } from '../shop/utils/shop.open.js';


// Only the fields a small card needs
const PRODUCT_CARD_FIELDS = 'name media categoryId';
const SHOP_CARD_FIELDS =
  'name slug logoUrl address.city verificationStatus deliveryEstimate openingHours';
const SERVICE_CARD_FIELDS =
  'name slug images startingPrice currency durationMinutes workingHours';

@Injectable()
export class FeaturedService {
  constructor(
    @InjectModel(Product.name)
    private readonly Product: Model<Product>,

    @InjectModel(ProductVariant.name)
    private readonly variants: Model<ProductVariant>,

    @InjectModel(Shop.name)
    private readonly shop: Model<Shop>,

    @InjectModel(LocalService.name)
    private readonly services: Model<LocalService>,
  ) {}

  // Home page: three "Featured" sections
  async listFeatured(query: FeaturedDto) {
    // Only items marked as featured AND active
    const filter: Record<string, any> = { status: 'active', featured: true };

    const [products, shops, services] = await Promise.all([
      this.Product.find(filter).select(PRODUCT_CARD_FIELDS).sort({ createdAt: -1 }).limit(query.limit).lean(),
      this.shop.find(filter).select(SHOP_CARD_FIELDS).sort({ createdAt: -1 }).limit(query.limit).lean(),
      this.services.find(filter).select(SERVICE_CARD_FIELDS).sort({ createdAt: -1 }).limit(query.limit).lean(),
    ]);

    // Price is in variants: show the lowest one
    const prices = await this.lowestPrices(products.map((row) => row._id));

    return {
      products: products.map((row) => ({
        id: row._id,
        name: row.name,
        image: row.media?.find((m) => m.kind === 'image')?.url ?? null,
        categoryId: row.categoryId,
        price: prices.get(String(row._id)) ?? null, // null = no active variant
      })),

      shops: shops.map((row) => ({
        id: row._id,
        name: row.name,
        slug: row.slug,
        logoUrl: row.logoUrl ?? null,
        city: row.address?.city,
        verified: row.verificationStatus === 'verified',
        deliveryEstimate: row.deliveryEstimate ?? null,
        isOpen: isOpenNow(row.openingHours),
      })),

      services: services.map((row) => ({
        id: row._id,
        name: row.name,
        slug: row.slug,
        image: row.images?.[0] ?? null,
        startingPrice: row.startingPrice,
        currency: row.currency,
        durationMinutes: row.durationMinutes,
        availableToday: isAvailableToday(row.workingHours),
      })),
    };
  }

  // Admin: mark / unmark as featured
  async setFeatured(type: FeaturedType, id: string, featured: boolean) {
    const model = this.modelFor(type);

    const item = await model
      .findByIdAndUpdate(id, { featured }, { new: true })
      .select('name featured')
      .lean<{ _id: unknown; name: string; featured: boolean }>();

    if (!item) {
      throw new NotFoundException(`${type} item not found`);
    }
    return { id, type, name: item.name, featured: item.featured };
  }

  private modelFor(type: FeaturedType): Model<any> {
    switch (type) {
      case FeaturedType.Products:
        return this.Product;
      case FeaturedType.Shops:
        return this.shop;
      case FeaturedType.Services:
        return this.services;
      default:
        throw new Error(`Unsupported featured type: ${type}`);
    }
  }

  // Map: productId -> lowest active variant price
  private async lowestPrices(productIds: Types.ObjectId[]): Promise<Map<string, number>> {
    if (productIds.length === 0) return new Map();

    const rows = await this.variants.aggregate<{ _id: Types.ObjectId; price: number }>([
      { $match: { productId: { $in: productIds }, status: 'active' } },
      { $group: { _id: '$productId', price: { $min: '$price' } } },
    ]);

    return new Map(rows.map((row) => [String(row._id), row.price]));
  }
}
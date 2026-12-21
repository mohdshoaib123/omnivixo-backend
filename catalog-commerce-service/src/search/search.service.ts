import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductVariant } from '../product/schema/product.schema.js';
import { Shop } from '../shop/schema/shop.schema.js';
import { LocalService } from '../local-services/schema/local-service.schema.js';
import { SearchDto } from './dto/search.dto.js';
import { isOpenNow } from '../shop/utils/shop.open.js';
import { isAvailableToday } from '../local-services/utils/service-hours.util.js';


// "a+b" should be searched as text, not as a regex
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// { $or: [ {name: /text/i}, {description: /text/i} ] }
function matchAny(fields: string[], text: string) {
  return {
    $or: fields.map((field) => ({ [field]: { $regex: text, $options: 'i' } })),
  };
}

@Injectable()
export class SearchService {
  constructor(
    @InjectModel(Product.name)
    private readonly products: Model<Product>,

    @InjectModel(ProductVariant.name)
    private readonly variants: Model<ProductVariant>,

    @InjectModel(Shop.name)
    private readonly shops: Model<Shop>,

    @InjectModel(LocalService.name)
    private readonly services: Model<LocalService>,
  ) {}

  // Search products, shops and services with one text
  async search(query: SearchDto) {
    const text = escapeRegex(query.q);
    const all = !query.type;

    // Run only the searches we need, all at the same time
    const [products, shops, services] = await Promise.all([
      all || query.type === 'products' ? this.searchProducts(text, query) : null,
      all || query.type === 'shops' ? this.searchShops(text, query) : null,
      all || query.type === 'services' ? this.searchServices(text, query) : null,
    ]);

    return {
      query: query.q,
      ...(products && { products }),
      ...(shops && { shops }),
      ...(services && { services }),
    };
  }

  private async searchProducts(text: string, query: SearchDto) {
    const filter: Record<string, any> = {
      status: 'active',
      ...matchAny(['name', 'description'], text),
    };
    const skip = (query.page - 1) * query.limit;

    const [rows, total] = await Promise.all([
      this.products
        .find(filter)
        .select('name images categoryId')
        .sort({ name: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.products.countDocuments(filter),
    ]);

    // Price is in variants: show the lowest one
    const prices = await this.lowestPrices(rows.map((row) => row._id));

   const items = rows.map((row) => ({
  id: row._id,
  name: row.name,
  image: row.media?.find((m) => m.kind === 'image')?.url ?? null,
  categoryId: row.categoryId,
  price: prices.get(String(row._id)) ?? null,
}));

    return { items, page: query.page, limit: query.limit, total };
  }

  private async searchShops(text: string, query: SearchDto) {
    const filter: Record<string, any> = {
      status: 'active',
      ...matchAny(['name', 'description', 'address.city'], text),
    };
    const skip = (query.page - 1) * query.limit;

    const [rows, total] = await Promise.all([
      this.shops
        .find(filter)
        .select('name slug logoUrl address.city verificationStatus deliveryEstimate openingHours')
        .sort({ name: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.shops.countDocuments(filter),
    ]);

    const items = rows.map((row) => ({
      id: row._id,
      name: row.name,
      slug: row.slug,
      logoUrl: row.logoUrl ?? null,
      city: row.address?.city,
      verified: row.verificationStatus === 'verified',
      deliveryEstimate: row.deliveryEstimate ?? null,
      isOpen: isOpenNow(row.openingHours),
    }));

    return { items, page: query.page, limit: query.limit, total };
  }

  private async searchServices(text: string, query: SearchDto) {
    const filter: Record<string, any> = {
      status: 'active',
      ...matchAny(['name', 'description'], text),
    };
    const skip = (query.page - 1) * query.limit;

    const [rows, total] = await Promise.all([
      this.services
        .find(filter)
        .select('name slug images startingPrice currency durationMinutes workingHours')
        .sort({ name: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.services.countDocuments(filter),
    ]);

    const items = rows.map((row) => ({
      id: row._id,
      name: row.name,
      slug: row.slug,
      image: row.images?.[0] ?? null,
      startingPrice: row.startingPrice,
      currency: row.currency,
      durationMinutes: row.durationMinutes,
      availableToday: isAvailableToday(row.workingHours),
    }));

    return { items, page: query.page, limit: query.limit, total };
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
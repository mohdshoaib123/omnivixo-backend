import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection,  Model } from 'mongoose';

import { AdminUpdateShopDto, CreateShopDto, ShopsDto, NearbyShopsDto, UpdateShopDto, VendorListShopsDto } from './dto/shop.dto.js';
import { Shop } from './schema/shop.schema.js';
import { ReviewsService } from '../review/review.service.js';
import { isOpenNow } from './utils/shop.open.js';

// latitude/longitude (what the API users send)  ->  GeoJSON (what MongoDB wants)
// MongoDB order is [longitude, latitude]
const toPoint = (latitude: number, longitude: number) => ({
  type: 'Point' as const,
  coordinates: [Number(longitude), Number(latitude)] as [number, number],
});

// "a+b" should be searched as text, not as a regex
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class ShopsService {
  constructor(
    @InjectModel(Shop.name)
    private readonly shops: Model<Shop>,

    // Used only to count a shop's products (the products collection)
    @InjectConnection()
    private readonly connection: Connection,

    private readonly reviewsService: ReviewsService,
  ) {}

  /* ================================================================ */
  /* Public (customers)                                                */
  /* ================================================================ */

  /** Shop directory: active shops with optional search and filters. */
  async getShops(query: ShopsDto) {
  const filter: Record<string, any> = { status: 'active' };

  if (query.q) {
    filter.name = { $regex: escapeRegex(query.q), $options: 'i' };
  }
  if (query.category) {
    filter.categoryId = query.category;
  }
  if (query.city) {
    filter['address.city'] = { $regex: `^${escapeRegex(query.city)}$`, $options: 'i' };
  }
  if (query.verified) {
    filter.verificationStatus = 'verified';
  }

  const skip = (query.page - 1) * query.limit;

  const [shops, total] = await Promise.all([
    this.shops
      .find(filter)
      .select('-vendorId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    this.shops.countDocuments(filter),
  ]);

  const items = shops.map((shop) => ({
    ...shop,
    isOpen: isOpenNow(shop.openingHours),
  }));

  return { items, page: query.page, limit: query.limit, total };
}

  /** One shop with open state, product count and rating summary. */
  async getShop(shopId: string) {
    const shop = await this.shops
      .findOne({ _id: shopId, status: 'active' })
      .select('-vendorId')
      .lean();

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    const [productCount, rating] = await Promise.all([
      this.connection
        .collection('products')
        .countDocuments({ shopId: shop._id, status: 'active' }),
      this.reviewsService.getSummary('shop', shopId),
    ]);

    return {
      ...shop,
      isOpen: isOpenNow(shop.openingHours),
      productCount,
      rating, // { average, count, breakdown }
    };
  }

  /** Shop pictures: logo, cover and gallery. */
  async getMedia(shopId: string) {
    const shop = await this.shops
      .findOne({ _id: shopId, status: 'active' })
      .select('logoUrl coverUrl images')
      .lean();

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }
    return { logoUrl: shop.logoUrl, coverUrl: shop.coverUrl, images: shop.images };
  }

  /** Active shops around a point, nearest first, with the distance. */
  async getNearbyShops(query: NearbyShopsDto) {
    const shops = await this.shops.aggregate([
      {
        // $geoNear must be the FIRST stage. It needs the 2dsphere index.
        $geoNear: {
          near: toPoint(Number(query.latitude), Number(query.longitude)),
          distanceField: 'distanceMeters',
          maxDistance: query.radiusKm * 1000,
          spherical: true,
          query: { status: 'active' },
        },
      },
      { $limit: query.limit },
      { $project: { vendorId: 0 } },
    ]);

    const items = shops.map((shop) => ({
      ...shop,
      distanceKm: Math.round(shop.distanceMeters / 100) / 10, // 1 decimal
      isOpen: isOpenNow(shop.openingHours),
    }));

    return { items, limit: query.limit };
  }

  /* ================================================================ */
  /* Vendor                                                            */
  /* ================================================================ */

  /** The vendor's own shops (active and inactive). */
  getVendorShops(vendorId: string, query: VendorListShopsDto) {
   const filter: Record<string, any> = { vendorId };
    if (query.status) {
      filter.status = query.status;
    }
    return this.shops.find(filter).sort({ createdAt: -1 }).lean();
  }

  async getVendorShop(vendorId: string, shopId: string) {
    const shop = await this.shops.findOne({ _id: shopId, vendorId }).lean();

    if (!shop) {
      // 404 (not 403) so we do not reveal that the shop exists
      throw new NotFoundException('Shop not found');
    }
    return { ...shop, isOpen: isOpenNow(shop.openingHours) };
  }

  async createShop(vendorId: string, dto: CreateShopDto) {
    const { latitude, longitude, ...details } = dto;

    try {
      return await this.shops.create({
        ...details,
        vendorId,
        location: toPoint(latitude, longitude),
        // verificationStatus starts as "pending" (schema default)
      });
    } catch (error: any) {
      // 11000 = MongoDB duplicate key (slug already used)
      if (error?.code === 11000) {
        throw new ConflictException('This slug already exists');
      }
      throw error;
    }
  }

  async updateShop(vendorId: string, shopId: string, dto: UpdateShopDto) {
    const { latitude, longitude, ...details } = dto;
    const changes: Record<string, unknown> = { ...details };

    // The map position changes only when BOTH numbers are sent
    if (latitude !== undefined || longitude !== undefined) {
      if (latitude === undefined || longitude === undefined) {
        throw new BadRequestException('Send both latitude and longitude');
      }
      changes.location = toPoint(latitude, longitude);
    }

    const shop = await this.shops
      .findOneAndUpdate({ _id: shopId, vendorId }, changes, { new: true })
      .lean();

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }
    return shop;
  }

  /* ================================================================ */
  /* Admin                                                             */
  /* ================================================================ */

  /** Verify / reject a shop, or switch it active / inactive. */
  async adminUpdate(shopId: string, dto: AdminUpdateShopDto) {
    const shop = await this.shops
      .findByIdAndUpdate(shopId, dto, { new: true })
      .lean();

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }
    return shop;
  }
}
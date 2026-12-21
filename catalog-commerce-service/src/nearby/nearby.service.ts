import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OpeningHour, Shop } from '../shop/schema/shop.schema.js';
import { NearbyShopsDto } from './dto/nearby.dto.js';
import { isOpenNow } from '../shop/utils/shop.open.js';


// What the $geoNear query returns for each shop
interface NearbyShopRow {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  logoUrl?: string;
  address?: { city?: string };
  verificationStatus: string;
  deliveryEstimate?: string;
  openingHours?: OpeningHour[];
  distanceMeters: number;
}

@Injectable()
export class NearbyService {
  constructor(
    @InjectModel(Shop.name)
    private readonly shops: Model<Shop>,
  ) {}

  /** Active shops around a point, nearest first, with the distance. */
  async nearbyShops(query: NearbyShopsDto) {
    const rows = await this.shops.aggregate<NearbyShopRow>([
      {
        // $geoNear must be the FIRST stage. It needs the 2dsphere index on "location".
        $geoNear: {
          // GeoJSON order is [longitude, latitude] (longitude FIRST)
          near: {
            type: 'Point',
            coordinates: [Number(query.longitude), Number(query.latitude)],
          },
          distanceField: 'distanceMeters',
          maxDistance: query.radiusKm * 1000,
          spherical: true,
          query: { status: 'active' },
        },
      },
      { $limit: query.limit },
      {
        // Only the fields a shop card needs
        $project: {
          name: 1,
          slug: 1,
          logoUrl: 1,
          'address.city': 1,
          verificationStatus: 1,
          deliveryEstimate: 1,
          openingHours: 1,
          distanceMeters: 1,
        },
      },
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
      distanceKm: Math.round(row.distanceMeters / 100) / 10, // 1 decimal
    }));

    return { items, limit: query.limit };
  }
}
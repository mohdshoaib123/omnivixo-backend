import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../product/schema/product.schema.js';
import { Shop } from '../shop/schema/shop.schema.js';
import { LocalService } from '../local-services/schema/local-service.schema.js';


/**
 * Pictures of products, shops and services.
 * This module only LISTS pictures. Uploading a file to S3 and saving
 * its URL is a separate job (needs the S3 adapter from libs/persistence).
 */
@Injectable()
export class MediaService {
  constructor(
    @InjectModel(Product.name)
    private readonly Product: Model<Product>,

    @InjectModel(Shop.name)
    private readonly Shop: Model<Shop>,

    @InjectModel(LocalService.name)
    private readonly services: Model<LocalService>,
  ) {}

  /** Product gallery. */
  async getProductMedia(productId: string) {
    const product = await this.Product
      .findOne({ _id: productId, status: 'active' })
      .select('images')
      .lean();

    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return { images: product.media};
  }

  /** Shop logo, cover picture and gallery. */
  async getShopMedia(shopId: string) {
    const shop = await this.Shop
      .findOne({ _id: shopId, status: 'active' })
      .select('logoUrl coverUrl images')
      .lean();

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }
    return { logoUrl: shop.logoUrl ?? null, coverUrl: shop.coverUrl ?? null, images: shop.images };
  }

  /** Service gallery. */
  async getServiceMedia(serviceId: string) {
    const service = await this.services
      .findOne({ _id: serviceId, status: 'active' })
      .select('images')
      .lean();

    if (!service) {
      throw new NotFoundException('Service not found');
    }
    return { images: service.images };
  }
}
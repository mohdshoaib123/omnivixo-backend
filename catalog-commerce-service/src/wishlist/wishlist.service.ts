import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Wishlist } from './schema/wishlist.schema.js';
import { Product } from '../product/schema/product.schema.js';
import { MAX_WISHLIST_ITEMS, ReplaceWishlistDto } from './dto/wishlist.dto.js';


@Injectable()
export class WishlistService {
  constructor(
    @InjectModel(Wishlist.name)
    private readonly wishlists: Model<Wishlist>,
    @InjectModel(Product.name)
    private readonly products: Model<Product>,
  ) {}

  async getWishlist(customerId: string) {
    const productIds = await this.getSavedIds(customerId);

    const products = await this.products
      .find({ _id: { $in: productIds }, status: 'active' })
      .select('name images categoryId')
      .lean();
    const byId = new Map(products.map((p) => [String(p._id), p]));

    // naya saved pehle, jo active nahi wo hata do
    const items = [...productIds].reverse().flatMap((id) => {
      const p = byId.get(id);
      return p
        ? { id: p._id, name: p.name, image: p.media?.[0] ?? null, categoryId: p.categoryId }
        : [];
    });

    return { productIds, items };
  }

  async replace(customerId: string, dto: ReplaceWishlistDto) {
    const found = await this.products.find({ _id: { $in: dto.productIds } }).select('_id').lean();
    const existing = new Set(found.map((p) => String(p._id)));
    const productIds = [...new Set(dto.productIds)].filter((id) => existing.has(id));

    await this.wishlists.updateOne({ customerId }, { productIds }, { upsert: true });
    return this.getWishlist(customerId);
  }

  async add(customerId: string, productId: string) {
    if (!(await this.products.exists({ _id: productId, status: 'active' }))) {
      throw new NotFoundException('Product not found');
    }

    const saved = await this.getSavedIds(customerId);
    if (!saved.includes(productId) && saved.length >= MAX_WISHLIST_ITEMS) {
      throw new BadRequestException(`Wishlist can have at most ${MAX_WISHLIST_ITEMS} products`);
    }

    await this.wishlists.updateOne(
      { customerId },
      { $addToSet: { productIds: productId } },
      { upsert: true },
    );
    return this.getWishlist(customerId);
  }

  async remove(customerId: string, productId: string) {
    await this.wishlists.updateOne({ customerId }, { $pull: { productIds: productId } });
    return this.getWishlist(customerId);
  }

  private async getSavedIds(customerId: string): Promise<string[]> {
    const wishlist = await this.wishlists.findOne({ customerId }).lean();
    return (wishlist?.productIds ?? []).map(String);
  }
}
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductVariant } from '../product/schema/product.schema.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { Cart, CartItem } from './dto/cart.dto.js';
import { AddToCartDto, MAX_CART_LINES, MAX_QUANTITY_PER_ITEM, UpdateCartItemDto } from './schema/cart.schema.js';

@Injectable()
export class CartService {
  constructor(
    @InjectModel(Cart.name) private readonly Cart: Model<Cart>,
    @InjectModel(ProductVariant.name) private readonly variants: Model<ProductVariant>,
    @InjectModel(Product.name) private readonly products: Model<Product>,
    private readonly inventory: InventoryService,
  ) {}

  async getCart(customerId: string) {
    const cart = await this.Cart.findOne({ customerId }).lean();
    return this.buildView(cart?.items ?? []);
  }

  async addItem(customerId: string, { variantId, quantity }: AddToCartDto) {
    const cart = await this.getOrCreate(customerId);
    const line = cart.items.find((i) => String(i.variantId) === variantId);
    const total = (line?.quantity ?? 0) + quantity;

    if (total > MAX_QUANTITY_PER_ITEM) {
      throw new BadRequestException(`You can buy at most ${MAX_QUANTITY_PER_ITEM} of one item`);
    }
    if (!line && cart.items.length >= MAX_CART_LINES) {
      throw new BadRequestException(`Cart can have at most ${MAX_CART_LINES} different items`);
    }
    return this.setQuantity(cart, variantId, total);
  }

  async updateItem(customerId: string, variantId: string, { quantity }: UpdateCartItemDto) {
    const cart = await this.getOrCreate(customerId);
    if (!cart.items.some((i) => String(i.variantId) === variantId)) {
      throw new NotFoundException('This item is not in your cart');
    }
    return this.setQuantity(cart, variantId, quantity);
  }

  async removeItem(customerId: string, variantId: string) {
    await this.Cart.updateOne({ customerId }, { $pull: { items: { variantId } } });
    return this.getCart(customerId);
  }

  async clear(customerId: string): Promise<void> {
    await this.Cart.updateOne({ customerId }, { items: [] });
  }

  private getOrCreate(customerId: string) {
    return this.Cart.findOneAndUpdate(
      { customerId },
      { $setOnInsert: { items: [] } },
      { upsert: true, returnDocument: 'after' },
    );
  }

  /** Check karo, quantity set karo, save karo */
  private async setQuantity(
    cart: Awaited<ReturnType<CartService['getOrCreate']>>,
    variantId: string,
    quantity: number,
  ) {
    const { available, active } = await this.getDetails(variantId);
    if (!active) throw new NotFoundException('This item is not available');
    if (available === 0) throw new ConflictException('This item is out of stock');
    if (quantity > available) throw new ConflictException(`Only ${available} left in stock`);

    const line = cart.items.find((i) => String(i.variantId) === variantId);
    if (line) line.quantity = quantity;
    else cart.items.push({ variantId: new Types.ObjectId(variantId), quantity });

    await cart.save();
    return this.buildView(cart.items);
  }

  /** Ek variant ka product, stock aur status */
  private async getDetails(variantId: string) {
    const variant = await this.variants.findById(variantId).lean();
    const product = variant ? await this.products.findById(variant.productId).lean() : null;
    const stock = await this.inventory.getAvailability([variantId]);

    return {
      variant,
      product,
      available: stock.get(variantId) ?? 0,
      active: variant?.status === 'active' && product?.status === 'active',
    };
  }

  private async buildLine({ variantId, quantity }: CartItem) {
    const { variant, product, available, active } = await this.getDetails(String(variantId));
   const unitPrice = variant?.price?.amount ?? 0;

    let status = 'ok';
    if (!active) status = 'unavailable';
    else if (available === 0) status = 'out_of_stock';
    else if (quantity > available) status = 'not_enough_stock';

    return {
      variantId,
      productId: variant?.productId ?? null,
      name: product?.name ?? null,
      image: product?.images?.[0] ?? null,
      sku: variant?.sku ?? null,
      unitPrice,
      quantity,
      lineTotal: unitPrice * quantity,
      availableQuantity: available,
      status,
    };
  }

  private async buildView(items: CartItem[]) {
    const lines = await Promise.all(items.map((item) => this.buildLine(item)));

    let itemCount = 0;
    let subtotal = 0;
    for (const line of lines) {
      itemCount += line.quantity;
      if (line.status === 'ok') subtotal += line.lineTotal;
    }

    return { currency: 'INR', items: lines, itemCount, subtotal };
  }
}
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CheckoutSession } from './schema/checkout.session.schema.js';
import { Product, ProductVariant } from '../product/schema/product.schema.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { PricingService } from './pricing/pricing.service.js';
import { Cart } from '../cart/dto/cart.dto.js';
import { Address } from '../address/schema/address.schema.js';
import { CreateCheckoutDto } from './dto/checkout.dto.js';
import { PricingLine } from './pricing/pricing.calculator.js';
import { CHECKOUT_EXPIRY_GRACE_SECONDS, CHECKOUT_TTL_MINUTES, CURRENCY } from './checkout.config.js';


type SessionRecord = CheckoutSession & { _id: Types.ObjectId };

const toStock = (items: { variantId: unknown; quantity: number }[]) =>
  items.map((i) => ({ variantId: String(i.variantId), quantity: i.quantity }));

@Injectable()
export class CheckoutService {
  constructor(
    @InjectModel(CheckoutSession.name)
    private readonly sessions: Model<CheckoutSession>,
    @InjectModel(Cart.name)
    private readonly carts: Model<Cart>,
    @InjectModel(Address.name)
    private readonly addresses: Model<Address>,
    @InjectModel(ProductVariant.name)
    private readonly variants: Model<ProductVariant>,
    @InjectModel(Product.name)
    private readonly products: Model<Product>,
    private readonly inventory: InventoryService,
    private readonly pricing: PricingService,
  ) {}

  // POST /checkout
  async create(customerId: string, idempotencyKey: string, dto: CreateCheckoutDto) {
    // same key dobara (retry / double click): wahi quote
    const old = await this.replayByKey(customerId, idempotencyKey, dto);
    if (old) return old;

    const cart = await this.carts.findOne({ customerId }).lean();
    if (!cart?.items.length) throw new BadRequestException('Your cart is empty');

    const address = await this.addresses.findOne({ _id: dto.addressId, customerId }).lean();
    if (!address) throw new NotFoundException('Address not found');

    // current product data
    const variants = await this.variants
      .find({ _id: { $in: cart.items.map((i) => i.variantId) } })
      .lean();
    const products = await this.products
      .find({ _id: { $in: variants.map((v) => v.productId) } })
      .lean();

    const unavailable: string[] = [];
    const lines: PricingLine[] = [];

    for (const item of cart.items) {
      const variant = variants.find((v) => String(v._id) === String(item.variantId));
      const product = products.find((p) => String(p._id) === String(variant?.productId));

      if (variant?.status !== 'active' || product?.status !== 'active') {
        unavailable.push(String(item.variantId));
        continue;
      }

      lines.push({
        productId: String(product._id),
        variantId: String(variant._id),
        vendorId: String(product.vendorId),
        categoryId: String(product.categoryId),
        name: product.name,
        sku: variant.sku,
        imageUrl: product.images?.[0]?.url,
        listUnitPrice: variant.price.amount,
        quantity: item.quantity,
      });
    }

    if (unavailable.length) {
      throw new ConflictException({
        message: 'Some items in your cart are not available any more',
        variantIds: unavailable,
      });
    }

    const priced = await this.pricing.price({ lines, country: address.country });

    // purane open quote ka stock wapas (same key wale ko chhod kar)
    const open = await this.sessions
      .find({ customerId, status: 'open', idempotencyKey: { $ne: idempotencyKey } })
      .lean();
    for (const session of open) {
      await this.closeSession(session as SessionRecord, 'cancelled');
    }

    const held = toStock(priced.lines);
    try {
      await this.inventory.reserve(held);
    } catch (error) {
      // shayad same key wali dusri request ne stock le liya
      const twin = await this.replayByKey(customerId, idempotencyKey, dto);
      if (twin) return twin;
      throw error;
    }

    try {
      const { recipient, phone, line1, line2, city, region, postalCode, country } = address;

      const session = await this.sessions.create({
        customerId,
        idempotencyKey,
        addressId: dto.addressId,
        status: 'open',
        expiresAt: new Date(Date.now() + CHECKOUT_TTL_MINUTES * 60 * 1000),
        currency: CURRENCY,
        items: priced.lines.map((line) => ({ ...line, lineTotal: line.lineAmount })),
        addressSnapshot: { recipient, phone, line1, line2, city, region, postalCode, country },
        priceBreakdown: priced.breakdown,
      });

      return this.toQuote(session.toObject() as SessionRecord);
    } catch (error: any) {
      await this.inventory.release(held);

      // 11000: dusri request ne quote pehle save kar diya
      if (error?.code === 11000) {
        const twin = await this.replayByKey(customerId, idempotencyKey, dto);
        if (twin) return twin;
      }
      throw error;
    }
  }

  // GET /checkout/:id
  async getOwn(customerId: string, sessionId: string) {
    const session = await this.sessions.findOne({ _id: sessionId, customerId }).lean();
    if (!session) throw new NotFoundException('Checkout session not found');
    return this.toQuote(session as SessionRecord);
  }

  // DELETE /checkout/:id
  async cancel(customerId: string, sessionId: string): Promise<void> {
    const session = await this.sessions.findOne({ _id: sessionId, customerId }).lean();
    if (!session) throw new NotFoundException('Checkout session not found');
    if (session.status === 'consumed') {
      throw new ConflictException('An order was already placed from this checkout');
    }
    if (session.status === 'open') {
      await this.closeSession(session as SessionRecord, 'cancelled');
    }
  }

  // Internal: Order service ke liye
  getForOrder(sessionId: string, customerId: string) {
    return this.getOwn(customerId, sessionId);
  }

  async consume(sessionId: string, orderId: string) {
    const session = await this.sessions
      .findOneAndUpdate(
        { _id: sessionId, status: 'open' },
        { $set: { status: 'consumed', orderId, consumedAt: new Date() } },
        { new: true },
      )
      .lean();

    if (!session) {
      const existing = await this.sessions.findById(sessionId).lean();
      if (!existing) throw new NotFoundException('Checkout session not found');
      if (existing.status === 'consumed' && String(existing.orderId) === orderId) {
        return { status: 'consumed' };
      }
      throw new ConflictException(`This checkout is ${existing.status}`);
    }

    const items = toStock(session.items);
    await this.inventory.commit(items);
    await this.carts.updateOne(
      { customerId: session.customerId },
      { $pull: { items: { variantId: { $in: items.map((i) => i.variantId) } } } },
    );
    return { status: 'consumed' };
  }

  // Cleanup job
  async expireStaleSessions(): Promise<number> {
    const cutoff = new Date(Date.now() - CHECKOUT_EXPIRY_GRACE_SECONDS * 1000);
    const stale = await this.sessions
      .find({ status: 'open', expiresAt: { $lt: cutoff } })
      .limit(100)
      .lean();

    let expired = 0;
    for (const session of stale) {
      if (await this.closeSession(session as SessionRecord, 'expired')) expired++;
    }
    return expired;
  }

  /* ---------- helpers ---------- */

  private async replayByKey(customerId: string, idempotencyKey: string, dto: CreateCheckoutDto) {
    const session = await this.sessions.findOne({ customerId, idempotencyKey }).lean();
    if (!session) return null;
    if (String(session.addressId) !== dto.addressId) {
      throw new ConflictException('Idempotency-Key already used for a different checkout');
    }
    return this.toQuote(session as SessionRecord);
  }

  // Pehle status badlo, taaki stock do baar wapas na ho
  private async closeSession(session: SessionRecord, status: 'cancelled' | 'expired') {
    const won = await this.sessions.findOneAndUpdate(
      { _id: session._id, status: 'open' },
      { $set: { status } },
    );
    if (won) await this.inventory.release(toStock(session.items));
    return Boolean(won);
  }

  private toQuote(session: SessionRecord) {
    const timeIsUp = session.status === 'open' && session.expiresAt.getTime() <= Date.now();

    return {
      id: String(session._id),
      customerId: String(session.customerId),
      status: timeIsUp ? 'expired' : session.status,
      expiresAt: session.expiresAt.toISOString(),
      currency: session.currency,
      items: session.items.map(({ categoryId, dealId, ...item }) => ({
        ...item,
        productId: String(item.productId),
        variantId: String(item.variantId),
        vendorId: String(item.vendorId),
      })),
      addressSnapshot: session.addressSnapshot,
      priceBreakdown: session.priceBreakdown,
    };
  }
}
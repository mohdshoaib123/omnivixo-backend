import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Inventory } from './schema/inventory.schema.js';
import { Model, Types } from 'mongoose';
import { Product, ProductVariant } from '../product/schema/product.schema.js';
import { InventoryDto, SetStockDto } from './dto/inventory.dto.js';


export interface StockItem {
  variantId: string;
  quantity: number;
}


@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(Inventory.name)
    private readonly Inventory: Model<Inventory>,

    @InjectModel(ProductVariant.name)
    private readonly ProductVariant: Model<ProductVariant>,

    @InjectModel(Product.name)
    private readonly Product: Model<Product>,
  ) {}

  /* ================================================================ */
  /* Public                                                            */
  /* ================================================================ */

  /** Stock of one variant, for the product page ("In stock", "Only 3 left"). */
  async getPublic(variantId: string) {
    const variant = await this.ProductVariant
      .findOne({ _id: variantId, status: 'active' })
      .select('_id')
      .lean();

    if (!variant) {
      throw new NotFoundException('Variant not found');
    }

    const stock = await this.Inventory
      .findOne({ variantId })
      .select('availableQuantity')
      .lean();

    // No inventory row yet = the vendor never set stock = nothing to sell
    const availableQuantity = stock?.availableQuantity ?? 0;

    return { variantId, availableQuantity, inStock: availableQuantity > 0 };
  }

  /**
   * Stock of many variants at once. Used by the cart (and later by checkout).
   * Returns a Map: variantId -> availableQuantity.
   * A variant that is not in the Map has no stock row (treat it as 0).
   */
  async getAvailability(variantIds: string[]): Promise<Map<string, number>> {
    if (variantIds.length === 0) {
      return new Map();
    }

    const rows = await this.Inventory
      .find({ variantId: { $in: variantIds.map((id) => new Types.ObjectId(id)) } })
      .select('variantId availableQuantity')
      .lean();

    return new Map(rows.map((row) => [String(row.variantId), row.availableQuantity]));
  }

  /* ================================================================ */
  /* Vendor                                                            */
  /* ================================================================ */

  /** The vendor's own stock list, with product name and SKU. */
  async listOwn(vendorId: string, query: InventoryDto) {
   const filter: Record<string, unknown> = { vendorId };
    if (query.maxQuantity !== undefined) {
      filter.availableQuantity = { $lte: query.maxQuantity };
    }

    const skip = (query.page - 1) * query.limit;

    const [rows, total] = await Promise.all([
      this.Inventory
        .find(filter)
        .sort({ availableQuantity: 1 }) // lowest stock first
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.Inventory.countDocuments(filter),
    ]);

    // Add SKU and product name so the vendor can read the list
    const variants = await this.ProductVariant
      .find({ _id: { $in: rows.map((row) => row.variantId) } })
      .select('sku productId')
      .lean();
    const products = await this.Product
      .find({ _id: { $in: variants.map((variant) => variant.productId) } })
      .select('name')
      .lean();

    const variantById = new Map(variants.map((variant) => [String(variant._id), variant]));
    const productNameById = new Map(products.map((product) => [String(product._id), product.name]));

    const items = rows.map((row) => {
      const variant = variantById.get(String(row.variantId));
      return {
        variantId: row.variantId,
        sku: variant?.sku ?? null,
        productName: variant ? productNameById.get(String(variant.productId)) ?? null : null,
        availableQuantity: row.availableQuantity,
        reservedQuantity: row.reservedQuantity,
        updatedAt: row.updatedAt,
      };
    });

    return { items, page: query.page, limit: query.limit, total };
  }

  /** Set the stock of one of the vendor's variants. Creates the row if needed. */
  async setStock(vendorId: string, variantId: string, dto: SetStockDto) {
    await this.assertVariantOwner(vendorId, variantId);

    const stock = await this.Inventory
      .findOneAndUpdate(
        { variantId },
        { $set: { vendorId, availableQuantity: dto.availableQuantity } },
        { upsert: true, new: true }, // upsert = create the row on first use
      )
      .lean();

    return {
      variantId,
      availableQuantity: stock.availableQuantity,
      reservedQuantity: stock.reservedQuantity,
    };
  }

  /* ================================================================ */
  /* Helpers                                                           */
  /* ================================================================ */

  /** The variant must belong to a product of this vendor. */
  private async assertVariantOwner(vendorId: string, variantId: string): Promise<void> {
    const variant = await this.ProductVariant.findById(variantId).select('productId').lean();

    const owned =
      variant && (await this.Product.exists({ _id: variant.productId, vendorId }));

    if (!owned) {
      // 404 (not 403) so we do not reveal that the variant exists
      throw new NotFoundException('Variant not found');
    }
  }

  /** Stock hold karo: sab items ya kuch nahi */
async reserve(items: StockItem[]): Promise<void> {
  const done: StockItem[] = [];

  try {
    for (const { variantId, quantity } of items) {
      // check aur update ek saath, taaki do customer same stock na le sakein
      const result = await this.Inventory.updateOne(
        { variantId, availableQuantity: { $gte: quantity } },
        { $inc: { availableQuantity: -quantity, reservedQuantity: quantity } },
      );

      if (!result.modifiedCount) {
        throw new ConflictException({ message: 'Not enough stock', variantId });
      }
      done.push({ variantId, quantity });
    }
  } catch (error) {
    await this.release(done); // jo hold hua tha wo wapas
    throw error;
  }
}

/** Hold kiya stock wapas (cancel / expire) */
async release(items: StockItem[]): Promise<void> {
  for (const { variantId, quantity } of items) {
    await this.Inventory.updateOne(
      { variantId, reservedQuantity: { $gte: quantity } },
      { $inc: { availableQuantity: quantity, reservedQuantity: -quantity } },
    );
  }
}

/** Order ban gaya: hold wala stock sold */
async commit(items: StockItem[]): Promise<void> {
  for (const { variantId, quantity } of items) {
    await this.Inventory.updateOne(
      { variantId, reservedQuantity: { $gte: quantity } },
      { $inc: { reservedQuantity: -quantity } },
    );
  }
}
}
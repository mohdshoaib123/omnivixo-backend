import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {  InjectModel } from "@nestjs/mongoose";
import {  isValidObjectId, Model, Types } from "mongoose";
import { Product } from "./schema/product.schema.js";
import { PaginationQueryDto, ProductQueryDto } from "./dto/product.query.ts.js";
import { CreateProductDto, CreateProductVariantDto, UpdateProductDto, UpdateProductVariantDto, VendorProductsQueryDto } from "./dto/product.dto.js";
import { HydratedDocument } from "mongoose";


type ProductStatus = "draft" | "active" | "archived" | "moderated";

export interface ProductRecord {
  _id: Types.ObjectId;
  vendorId: Types.ObjectId;
  shopId: Types.ObjectId;
  name: string;
  description: string;
  categoryId: Types.ObjectId;
  brandId: Types.ObjectId | null;
  variantIds: Types.ObjectId[];
  media: Array<{ url: string; alt: string; kind: "image" | "video" }>;
  featured: boolean;
  status: ProductStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductVariantRecord {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  sku: string;
  attributes: Record<string, unknown>;
  price: { amount: number; currency: string };
  status: "active" | "inactive";
}

interface ShopRecord { _id: Types.ObjectId; vendorId: Types.ObjectId; status: string }
interface CategoryRecord { _id: Types.ObjectId; kind: string; status: string }
interface BrandRecord { _id: Types.ObjectId; status: string }
interface ReviewRecord {
  _id: Types.ObjectId;
  targetType: "product" | "shop" | "service";
  targetId: Types.ObjectId;
  status: "pending" | "published" | "rejected";
  createdAt: Date;
}



// Sirf active variants, sasta pehle
const ACTIVE_VARIANTS = {
  path: "variantIds",
  match: { status: "active" },
  options: { sort: { "price.amount": 1 } },
};

const SORTS: Record<string, Record<string, 1 | -1>> = {
  "name-asc": { name: 1 },
  "name-desc": { name: -1 },
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private readonly products: Model<ProductRecord>,
    @InjectModel(ProductVariant.name) private readonly variants: Model<ProductVariantRecord>,
    @InjectModel(Shop.name) private readonly shops: Model<ShopRecord>,
    @InjectModel(Category.name) private readonly categories: Model<CategoryRecord>,
    @InjectModel(Brand.name) private readonly brands: Model<BrandRecord>,
    @InjectModel(Review.name) private readonly reviews: Model<ReviewRecord>,
    
  ) {}

  /* ===================== PUBLIC PRODUCT APIs ===================== */

  async findAll(query:ProductQueryDto ) {
    const { q, featured, shop, category = [], brand = [], minPrice, maxPrice, page, limit } = query;

    if (![shop, ...category, ...brand].filter(Boolean).every(isValidObjectId)) {
      throw new BadRequestException("Invalid ID");
    }

    const filter: Record<string, unknown> = { status: "active" };
    if (q) filter.$text = { $search: q };
    if (featured) filter.featured = featured === "true";
    if (shop) filter.shopId = shop;
    if (category.length) filter.categoryId = { $in: category };
    if (brand.length) filter.brandId = { $in: brand };

    // Price filter: jin products ka koi active variant is range me hai
    if (minPrice !== undefined || maxPrice !== undefined) {
      if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
        throw new BadRequestException("minPrice cannot be greater than maxPrice");
      }
      const price: Record<string, number> = {};
      if (minPrice !== undefined) price.$gte = minPrice;
      if (maxPrice !== undefined) price.$lte = maxPrice;

      const productIds = await this.variants.distinct("productId", {
        status: "active",
        "price.amount": price,
      });
      filter._id = { $in: productIds };
    }

    const [items, total] = await Promise.all([
      this.products
        .find(filter)
        .populate("shopId", "name category")
        .populate("categoryId", "name slug")
        .populate("brandId", "name slug logoUrl")
        .populate(ACTIVE_VARIANTS)
        .sort(SORTS[query.sort ?? ""] ?? { createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.products.countDocuments(filter),
    ]);

    return { items, page, limit, total };
  }

  async findOne(id: string) {
    

    const product = await this.products
      .findOne({ _id: id, status: "active" })
      .populate("shopId", "name category description")
      .populate("categoryId", "name slug")
      .populate("brandId", "name slug logoUrl")
      .populate(ACTIVE_VARIANTS)
      .lean();
    if (!product) throw new NotFoundException("Product not found");
    return product;
  }

  async findProductVariants(id: string) {
  
    const product = await this.products
    .findOne({ _id: id, status: "active" })
    .select("_id")
    .lean();
  if (!product) throw new NotFoundException("Product not found");

    return this.variants
      .find({ productId: id, status: "active" })
      .sort({ "price.amount": 1 })
      .lean();
  }

  async findProductMedia(id: string) {

    const product = await this.products
      .findOne({ _id: id, status: "active" })
      .select("media")
      .lean();
    if (!product) throw new NotFoundException("Product not found");
    return product.media;
  }

  async findProductReviews(id: string, { page, limit }: PaginationQueryDto) {
  const product = await this.products.exists({ _id: id, status: "active" });
  if (!product) throw new NotFoundException("Product not found");

  const filter = { targetType: "product", targetId: id, status: "published" };

  const [items, total] = await Promise.all([
    this.reviews
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("rating text createdAt")
      .lean(),
    this.reviews.countDocuments(filter),
  ]);

  return { items, page, limit, total };
}

  /* ===================== VENDOR PRODUCT APIs ===================== */

  async findVendorProducts(vendorId: string, query: VendorProductsQueryDto) {
  const { page, limit, status, q } = query;

  const filter: Record<string, unknown> = { vendorId };
  if (status) filter.status = status;
  if (q) filter.$text = { $search: q };

  const [items, total] = await Promise.all([
    this.products
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    this.products.countDocuments(filter),
  ]);

  return { items, page, limit, total };
}
 async findVendorProduct(vendorId: string, productId: string) {
  const product = await this.products.findOne({ _id: productId, vendorId }).lean();
  if (!product) throw new NotFoundException("Product not found");
  return product;
}

  async createVendorProduct(vendorId: string, dto: CreateProductDto) {
  const shop = await this.shops.exists({ _id: dto.shopId, vendorId });
  if (!shop) throw new NotFoundException("Shop not found");

  const category = await this.categories.exists({
    _id: dto.categoryId,
    kind: "product",
    status: "active",
  });
  if (!category) throw new BadRequestException("Active product category required");

  if (dto.brandId) {
    const brand = await this.brands.exists({ _id: dto.brandId, status: "active" });
    if (!brand) throw new BadRequestException("Active brand required");
  }

  const product = await this.products.create({
    vendorId,
    shopId: dto.shopId,
    name: dto.name,
    description: dto.description ?? "",
    categoryId: dto.categoryId,
    brandId: dto.brandId ?? null,
    media: dto.media ?? [],
    status: "draft",
    variantIds: [],
  });
  return product.toObject();
}
 async updateVendorProduct(vendorId: string, productId: string, dto: UpdateProductDto) {
  const changes = Object.fromEntries(
    Object.entries(dto).filter(([, value]) => value !== undefined),
  );
  if (Object.keys(changes).length === 0) {
    throw new BadRequestException("At least one product field is required");
  }

  const product = await this.products.findOne({ _id: productId, vendorId });
  if (!product) throw new NotFoundException("Product not found");
  if (product.status === "moderated") {
    throw new ConflictException("Moderated products cannot be changed");
  }

  product.set(changes);

  const publishing = changes.status === "active";
  if (publishing || "categoryId" in changes || "brandId" in changes) {
    await this.checkProductRefs(product, vendorId, publishing);
  }

  await product.save();
  return product.toObject();
}

  async archive(vendorId: string, productId: string): Promise<void> {
    

    const product = await this.products.findOne({ _id: productId, vendorId });
    if (!product) throw new NotFoundException("Product not found");
    if (product.status === "moderated") {
      throw new ConflictException("Moderated products cannot be archived");
    }

    product.status = "archived";
    await product.save();
  }

  /* ===================== VENDOR VARIANT APIs ===================== */

  async createVariant(vendorId: string, productId: string, dto: CreateProductVariantDto) {
    

    const session = await this.connection.startSession();
    let createdVariant: ProductVariantRecord | undefined;

    try {
      await session.withTransaction(async () => {
        const product = await this.products
          .findOne({ _id: productId, vendorId, status: { $in: ["draft", "active"] } })
          .session(session);
        if (!product) throw new NotFoundException("Product not found");

        const [variant] = await this.variants.create(
          [
            {
              productId: product._id,
              sku: dto.sku,
              attributes: dto.attributes ?? {},
              price: dto.price,
              status: dto.status ?? "active",
            },
          ],
          { session },
        );
        product.variantIds.push(variant._id);
        await product.save({ session });
        createdVariant = variant.toObject();
      });
    } catch (error) {
      if ((error as { code?: number })?.code === 11000) {
        throw new ConflictException("A product variant with this SKU already exists");
      }
      throw error;
    } finally {
      await session.endSession();
    }

    if (!createdVariant) throw new Error("Product variant creation did not complete");
    return createdVariant;
  }

  async getProductVariants(vendorId: string, productId: string) {
    
    
const product = await this.products.findOne({
  _id: productId,
  vendorId,
});

if (!product) {
  throw new NotFoundException("Product not found");
}
    return this.variants.find({ productId }).sort({ sku: 1 }).lean();
  }

  async getProductVariant(vendorId: string, productId: string, variantId: string) {
    
    if (!(await this.products.exists({ _id: productId, vendorId }))) {
      throw new NotFoundException("Product not found");
    }

    const variant = await this.variants.findOne({ _id: variantId, productId }).lean();
    if (!variant) throw new NotFoundException("Product variant not found");
    return variant;
  }

  async updateVendorVariant(
  vendorId: string,
  productId: string,
  variantId: string,
  dto: UpdateProductVariantDto,
) {
  const changes = Object.fromEntries(
    Object.entries(dto).filter(([, value]) => value !== undefined),
  );
  if (Object.keys(changes).length === 0) {
    throw new BadRequestException("At least one variant field is required");
  }

  const product = await this.products
    .findOne({ _id: productId, vendorId })
    .select("status")
    .lean();
  if (!product) throw new NotFoundException("Product not found");
  if (product.status === "archived" || product.status === "moderated") {
    throw new ConflictException("Variants of this product cannot be changed");
  }

  const variant = await this.variants.findOne({ _id: variantId, productId });
  if (!variant) throw new NotFoundException("Product variant not found");

  // Active product ka aakhri active variant inactive nahi ho sakta
  const deactivating =
    changes.status === "inactive" && variant.status === "active" && product.status === "active";
  if (deactivating) {
    const activeCount = await this.variants.countDocuments({ productId, status: "active" });
    if (activeCount <= 1) {
      throw new ConflictException("An active product must have at least one active variant");
    }
  }

  variant.set(changes);

  try {
    await variant.save();
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      throw new ConflictException("A product variant with this SKU already exists");
    }
    throw error;
  }
  return variant.toObject();
}
  async archiveVariant(vendorId: string, productId: string, variantId: string): Promise<void> {
  const product = await this.products
    .findOne({ _id: productId, vendorId })
    .select("status")
    .lean();
  if (!product) throw new NotFoundException("Product not found");
  if (product.status === "archived" || product.status === "moderated") {
    throw new ConflictException("Variants of this product cannot be changed");
  }

  const variant = await this.variants.findOne({ _id: variantId, productId });
  if (!variant) throw new NotFoundException("Product variant not found");

  // Active product ka aakhri active variant archive nahi ho sakta
  if (product.status === "active" && variant.status === "active") {
    const activeCount = await this.variants.countDocuments({ productId, status: "active" });
    if (activeCount <= 1) {
      throw new ConflictException("An active product must have at least one active variant");
    }
  }

  variant.status = "inactive";
  await variant.save();
}





  // Shop, category, brand (aur publish par variant) sahi hain ya nahi
private async checkProductRefs(
  product: HydratedDocument<Product>,
  vendorId: string,
  publishing: boolean,
) {
  const shop = await this.shops.exists({
    _id: product.shopId,
    vendorId,
    ...(publishing && { status: "active" }),
  });
  if (!shop) throw new NotFoundException("Shop not found or not active");

  const category = await this.categories.exists({
    _id: product.categoryId,
    kind: "product",
    status: "active",
  });
  if (!category) throw new BadRequestException("Active product category required");

  if (product.brandId) {
    const brand = await this.brands.exists({ _id: product.brandId, status: "active" });
    if (!brand) throw new BadRequestException("Active brand required");
  }

  if (publishing) {
    const variants = await this.variants.countDocuments({
      productId: product._id,
      status: "active",
    });
    if (variants === 0) {
      throw new BadRequestException("Add at least one active variant before publishing");
    }
  }
}
}

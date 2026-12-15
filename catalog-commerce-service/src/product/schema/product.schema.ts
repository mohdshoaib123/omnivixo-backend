import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Schema as MongooseSchema, Types } from "mongoose";
import { MediaAssetSchema, MoneySchema } from "../../database/comman.schema.js";


@Schema({ timestamps: true, versionKey: false, collection: "products" })
export class Product {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  vendorId!: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: "Shop",
    required: true,
    index: true,
  })
  shopId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 180 })
  name!: string;

  @Prop({ type: String, trim: true, default: "" })
  description!: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: "Category",
    required: true,
    index: true,
  })
  categoryId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "Brand", default: null })
  brandId!: Types.ObjectId | null;

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: "ProductVariant" }],
    default: [],
  })
  variantIds!: Types.ObjectId[];

  @Prop({ type: [MediaAssetSchema], default: [] })
  media!: Array<{ url: string; alt: string; kind: "image" | "video" }>;

  @Prop({ type: Boolean, default: false, index: true })
  featured!: boolean;

  @Prop({
    type: String,
    enum: ["draft", "active", "archived", "moderated"],
    default: "draft",
    index: true,
  })
  status!: "draft" | "active" | "archived" | "moderated";
}

export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.index({ status: 1, categoryId: 1, createdAt: -1 });
ProductSchema.index({ name: "text", description: "text" });

@Schema({
  timestamps: true,
  versionKey: false,
  collection: "product_variants",
})
export class ProductVariant {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: "Product",
    required: true,
    index: true,
  })
  productId!: Types.ObjectId;

  @Prop({ type: String, required: true, uppercase: true, trim: true, unique: true })
  sku!: string;

  @Prop({ type: Map, of: MongooseSchema.Types.Mixed, default: {} })
  attributes!: Map<string, unknown>;

  @Prop({ type: MoneySchema, required: true })
  price!: { amount: number; currency: string };

  @Prop({
    type: String,
    enum: ["active", "inactive"],
    default: "active",
    required: true,
  })
  status!: "active" | "inactive";
}

export const ProductVariantSchema =
  SchemaFactory.createForClass(ProductVariant);

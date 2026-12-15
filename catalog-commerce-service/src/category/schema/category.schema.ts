import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type CategoryKind = 'product' | 'service';
export type CategoryStatus = 'active' | 'inactive';

@Schema({ collection: 'categories', timestamps: true })
export class Category {
  @Prop({ required: true, trim: true })
  name: string;

  // URL friendly name, e.g. "mens-shoes". Must be unique.
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;

  // Product categories and service categories live in one collection
  @Prop({ enum: ['product', 'service'], required: true })
  kind: CategoryKind;

  // For sub-categories: id of the parent. null = top level.
  @Prop({ type: Types.ObjectId, default: null })
  parentId: Types.ObjectId | null;

  @Prop()
  imageUrl?: string;

  // Order on the page (small number first)
  @Prop({ default: 0 })
  sortOrder: number;

  @Prop({ enum: ['active', 'inactive'], default: 'active' })
  status: CategoryStatus;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
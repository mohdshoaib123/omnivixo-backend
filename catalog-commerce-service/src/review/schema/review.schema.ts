import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type ReviewTargetType = 'product' | 'shop' | 'service';

// pending   = just submitted, waiting for moderation (not visible)
// published = visible to everyone and counted in the rating
// rejected  = hidden
export type ReviewStatus = 'pending' | 'published' | 'rejected';

@Schema({ collection: 'reviews', timestamps: true })
export class Review {
  // The customer who wrote the review
  @Prop({ type: Types.ObjectId, required: true, index: true })
  authorId: Types.ObjectId;

  // What is being reviewed: a product, a shop or a service
  @Prop({ enum: ['product', 'shop', 'service'], required: true })
  targetType: ReviewTargetType;

  @Prop({ type: Types.ObjectId, required: true })
  targetId: Types.ObjectId;

  // Order that proves the purchase (the order lives in the Order service)
  @Prop({ type: Types.ObjectId })
  orderId?: Types.ObjectId;

  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ trim: true, maxlength: 120 })
  title?: string;

  @Prop({ required: true, trim: true, maxlength: 2000 })
  text: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ enum: ['pending', 'published', 'rejected'], default: 'pending' })
  status: ReviewStatus;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);


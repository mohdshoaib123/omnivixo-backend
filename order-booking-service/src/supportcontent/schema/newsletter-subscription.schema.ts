import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type NewsletterSubscriptionDocument =
  HydratedDocument<NewsletterSubscription>;

@Schema({ collection: 'newsletter_subscriptions', timestamps: true })
export class NewsletterSubscription {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: Date, default: () => new Date() })
  consentAt?: Date;

  @Prop({ type: String, default: 'website' })
  source!: string;

  @Prop({
    required: true,
    enum: ['subscribed', 'unsubscribed'],
    default: 'subscribed',
  })
  status!: string;

  @Prop({ required: true, index: true })
  unsubscribeTokenHash!: string;
}

export const NewsletterSubscriptionSchema = SchemaFactory.createForClass(
  NewsletterSubscription,
);
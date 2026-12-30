import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type WebhookEventDocument = HydratedDocument<WebhookEvent>;

@Schema({ collection: 'payment_webhook_events', timestamps: true })
export class WebhookEvent {
  @Prop({ required: true, enum: ['razorpay', 'stripe'] })
  provider!: 'razorpay' | 'stripe';

  @Prop({ required: true })
  eventId!: string;

  @Prop({ required: true })
  eventType!: string;

  @Prop({
    required: true,
    enum: ['processed', 'ignored', 'failed'],
    default: 'processed',
  })
  status!: 'processed' | 'ignored' | 'failed';
}

export const WebhookEventSchema = SchemaFactory.createForClass(WebhookEvent);

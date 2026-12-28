import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SupportTicketDocument = HydratedDocument<SupportTicket>;

@Schema({ collection: 'support_tickets', timestamps: true })
export class SupportTicket {
  @Prop({ required: true, unique: true, index: true })
  ref!: string;

  @Prop({ type: String, default: null })
  customerId?: string | null;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, default: '' })
  store?: string;

  @Prop({ required: true })
  topic!: string;

  @Prop({
    type: [
      {
        body: { type: String, required: true },
        authorId: { type: String, default: 'requester' },
        createdAt: { type: Date, default: () => new Date() },
      },
    ],
    default: [],
  })
  messages!: Array<{ body: string; authorId: string; createdAt: Date }>;

  @Prop({
    required: true,
    enum: ['open', 'in_progress', 'resolved', 'closed'],
    default: 'open',
  })
  status!: string;
}

export const SupportTicketSchema = SchemaFactory.createForClass(SupportTicket);
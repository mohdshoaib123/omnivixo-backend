import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ContactSubmissionDocument = HydratedDocument<ContactSubmission>;

@Schema({ collection: 'contact_submissions', timestamps: true })
export class ContactSubmission {
  @Prop({ required: true, unique: true, index: true })
  ref!: string;

  @Prop({ required: true })
  fullName!: string;

  @Prop({ required: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, default: '' })
  phone?: string;

  @Prop({ required: true })
  subject!: string;

  @Prop({ type: String, default: '' })
  orderId?: string;

  @Prop({ required: true })
  message!: string;

  @Prop({
    required: true,
    enum: ['received', 'in_progress', 'resolved'],
    default: 'received',
  })
  status!: string;
}

export const ContactSubmissionSchema =
  SchemaFactory.createForClass(ContactSubmission);
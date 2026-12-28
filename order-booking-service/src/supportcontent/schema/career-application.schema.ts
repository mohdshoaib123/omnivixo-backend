import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CareerApplicationDocument = HydratedDocument<CareerApplication>;

@Schema({ collection: 'career_applications', timestamps: true })
export class CareerApplication {
  @Prop({ required: true, unique: true, index: true })
  ref!: string;

  @Prop({ required: true })
  fullName!: string;

  @Prop({ required: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true })
  phone!: string;

  @Prop({ required: true })
  roleId!: string;

  @Prop({ type: String, default: '' })
  roleTitle?: string;

  @Prop({ required: true })
  profileUrl!: string;

  @Prop({ type: String, default: '' })
  message?: string;

  @Prop({
    required: true,
    enum: ['submitted', 'reviewing', 'shortlisted', 'rejected'],
    default: 'submitted',
  })
  status!: string;
}

export const CareerApplicationSchema =
  SchemaFactory.createForClass(CareerApplication);
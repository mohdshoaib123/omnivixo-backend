import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CareerRoleDocument = HydratedDocument<CareerRole>;

@Schema({ collection: 'career_roles', timestamps: true })
export class CareerRole {
  @Prop({ required: true })
  title!: string;

  @Prop({ required: true, index: true })
  department!: string;

  @Prop({ required: true })
  location!: string;

  @Prop({ required: true })
  type!: string;

  @Prop({ required: true })
  summary!: string;

  @Prop({ type: [String], default: [] })
  responsibilities!: string[];

  @Prop({ type: [String], default: [] })
  requirements!: string[];

  @Prop({
    required: true,
    enum: ['draft', 'published', 'closed'],
    default: 'published',
    index: true,
  })
  status!: string;
}

export const CareerRoleSchema = SchemaFactory.createForClass(CareerRole);
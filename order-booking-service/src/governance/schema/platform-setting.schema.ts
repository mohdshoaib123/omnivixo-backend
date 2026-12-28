import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PlatformSettingDocument = HydratedDocument<PlatformSetting>;

@Schema({ collection: 'platform_settings', timestamps: true })
export class PlatformSetting {
  @Prop({ required: true, unique: true, index: true })
  key!: string;

  @Prop({ type: Object, required: true })
  value!: Record<string, any>;

  @Prop({ type: String, default: null })
  updatedBy?: string | null;
}

export const PlatformSettingSchema =
  SchemaFactory.createForClass(PlatformSetting);
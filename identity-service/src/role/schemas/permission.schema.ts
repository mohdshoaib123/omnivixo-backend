import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type PermissionDocument = HydratedDocument<Permission>;

@Schema({ timestamps: true, collection: "permissions" })
export class Permission {
  @Prop({ type: String, required: true, lowercase: true, unique: true })
  key: string;

  @Prop({ type: String, trim: true, default: "" })
  description: string;

  createdAt: Date;
  updatedAt: Date;
}

export const PermissionSchema = SchemaFactory.createForClass(Permission);
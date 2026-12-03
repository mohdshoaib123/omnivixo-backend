import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";



export const USER_ROLES = [
  "customer",
  "vendor",
  "rider",
  "smart-admin",
  "super-admin",
] as const;

export type RoleDocument = HydratedDocument<Role>;

@Schema({ timestamps: true, collection: "roles" })
export class Role {
  @Prop({ type: String, required: true, lowercase: true, unique: true })
  key: string;

  @Prop({ type: String, required: true, trim: true })
  name: string;

  @Prop({ type: [String], default: [] })
  permissionKeys: string[];

  @Prop({ type: String, trim: true, default: "" })
  description: string;
}

export const RoleSchema = SchemaFactory.createForClass(Role);

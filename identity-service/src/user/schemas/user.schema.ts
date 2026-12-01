import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
// import { USER_ROLES } from "../../roles/schemas/role.schema";
export const USER_ROLES = [
  "customer",
  "vendor",
  "rider",
  "smart-admin",
  "super-admin",
] as const;

export type UserDocument = HydratedDocument<User>;



@Schema({ timestamps: true, collection: "users" })
export class User {
  @Prop({
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    unique: true,
  })
  email: string;

  @Prop({ type: String, trim: true })
  phone?: string;

  @Prop({ type: String, required: true, select: false })
  passwordHash: string;

  @Prop({
    type: [{ type: String, enum: USER_ROLES }],
    required: true,
    default: ["customer"],
  })
  roles: string[];

  @Prop({
    type: String,
    enum: ["pending", "active", "suspended", "disabled"],
    default: "active",
    required: true,
  })
  status: string;

  @Prop({   type: {
    firstName: { type: String, trim: true, default: "" },
    lastName: { type: String, trim: true, default: "" },
    avatarUrl: { type: String, trim: true, default: "" },
  },
  default: () => ({}),
})
profile: {
  firstName: string;
  lastName: string;
  avatarUrl: string;
};

  createdAt: Date;
  updatedAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);



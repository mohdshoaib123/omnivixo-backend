import { Schema } from "mongoose";
import { timestamps } from "../../../database/schemas/common.schema";

export const USER_ROLES = [
  "customer",
  "vendor",
  "rider",
  "smart-admin",
  "super-admin",
] as const;

export const roleSchema = new Schema(
  {
    key: { type: String, required: true, lowercase: true, unique: true },
    name: { type: String, required: true, trim: true },
    permissionKeys: { type: [String], default: [] },
    description: { type: String, trim: true, default: "" },
  },
  { ...timestamps, collection: "roles" },
);

import { Schema } from "mongoose";
import { timestamps } from "../../../database/schemas/common.schema";

export const permissionSchema = new Schema(
  {
    key: { type: String, required: true, lowercase: true, unique: true },
    description: { type: String, trim: true, default: "" },
  },
  { ...timestamps, collection: "permissions" },
);

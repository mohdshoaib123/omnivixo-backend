import type { Request } from "express";
import { USER_ROLES } from "../user/schemas/user.schema.js";

export interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
    email: string;
    roles: string[];
  };
}
export type UserRole = (typeof USER_ROLES)[number];

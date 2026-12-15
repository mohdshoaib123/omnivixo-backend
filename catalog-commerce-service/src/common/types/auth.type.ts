import type { Request } from "express";


export interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
    email: string;
    roles: string[];
  };
}

export const USER_ROLES = [
  "customer",
  "vendor",
  "rider",
  "smart-admin",
  "super-admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];


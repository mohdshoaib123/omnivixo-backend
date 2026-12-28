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

export interface Money {
  amount: number; // integer minor units (e.g. INR paise)
  currency: string;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}


export type UserRole = (typeof USER_ROLES)[number];

 export const PLATFORM_SUPPORT_CONNECTION = 'platform_support';
export const PAYMENTS_VENDOR_FINANCE_CONNECTION = 'payments_vendor_finance';
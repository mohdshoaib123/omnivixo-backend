import { Transform, Type } from 'class-transformer';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const SELLER_TYPE_MAP: Record<string, string> = {
  'Product seller': 'product_seller',
  'Shop / store owner': 'shop_owner',
  'Service provider': 'service_provider',
  product_seller: 'product_seller',
  shop_owner: 'shop_owner',
  service_provider: 'service_provider',
};

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export class ApplySellerDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  businessName!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  ownerName!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.replace(/\s+/g, '') : value,
  )
  @IsString()
  @Matches(/^[6-9]\d{9}$/, {
    message: 'Phone must be a valid 10-digit Indian mobile number',
  })
  phone!: string;

  @Transform(({ value }) =>
    typeof value === 'string'
      ? (SELLER_TYPE_MAP[value.trim()] ?? value.trim())
      : value,
  )
  @IsIn(['product_seller', 'shop_owner', 'service_provider'])
  sellerType!: 'product_seller' | 'shop_owner' | 'service_provider';

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  category!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  city!: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const normalized = value.trim().toUpperCase();
    return normalized === '' ? undefined : normalized;
  })
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, {
    message: 'Invalid 15-character GSTIN format',
  })
  gstin?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  website?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(1000)
  about?: string;

  @IsBoolean()
  @Equals(true, { message: 'You must agree to seller terms to apply' })
  agreed!: boolean;
}

export class AdminVendorsQueryDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsIn([
    'active',
    'pending',
    'suspended',
    'rejected',
    'submitted',
    'under_review',
    'approved',
  ])
  status?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string'
      ? (SELLER_TYPE_MAP[value.trim()] ?? value.trim())
      : value,
  )
  @IsIn(['product_seller', 'shop_owner', 'service_provider'])
  type?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class ReviewVendorDto {
  @IsIn(['approve', 'reject', 'suspend'])
  decision!: 'approve' | 'reject' | 'suspend';

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(5000)
  commissionBasisPoints?: number;
}
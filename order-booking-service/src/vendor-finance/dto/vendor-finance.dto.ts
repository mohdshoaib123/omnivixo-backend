import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class VendorEarningsQueryDto {
  @IsOptional()
  @IsIn(['7d', '30d', '90d', '1y', 'all'])
  period?: '7d' | '30d' | '90d' | '1y' | 'all' = '30d';

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @IsIn(['pending', 'available', 'settled', 'reversed'])
  status?: 'pending' | 'available' | 'settled' | 'reversed';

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

export class RequestPayoutDto {
  // Optional: integer minor units (e.g. INR paise). Omit to withdraw full available balance.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  amount?: number;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  bankAccountRef?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  note?: string;
}

export class AdminTransactionsQueryDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsIn(['payment', 'commission', 'payout', 'refund'])
  type?: 'payment' | 'commission' | 'payout' | 'refund';

  @IsOptional()
  @IsIn(['success', 'pending', 'failed'])
  status?: 'success' | 'pending' | 'failed';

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
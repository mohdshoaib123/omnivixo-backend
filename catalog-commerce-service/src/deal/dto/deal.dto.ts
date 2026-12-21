import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import type { DealKind, DiscountType } from '../schema/deal.schema.js';

import {
  ArrayMaxSize,
  IsArray,
  IsDate,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/* ---------------- Query ---------------- */

export class DealsDto {
  // ?kind=flash
  @IsOptional()
  @IsIn(['flash', 'today', 'trending', 'regular'])
  kind?: string;

  // ?category=<categoryId>
  @IsOptional()
  @IsMongoId()
  category?: string;

  // ?brand=<brandId>
  @IsOptional()
  @IsMongoId()
  brand?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit: number = 10;
}

export class AdminDealsDto {
  // ?status=inactive  (admin also sees expired and future deals)
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

/* ---------------- Body ---------------- */

export class CreateDealDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn(['flash', 'today', 'trending', 'regular'])
  kind?: DealKind;

  // Pick products one by one ...
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsMongoId({ each: true })
  productIds?: string[];

  // ... or a whole category / brand
  @IsOptional()
  @IsMongoId()
  categoryId?: string;

  @IsOptional()
  @IsMongoId()
  brandId?: string;

  @IsIn(['percent', 'fixed'])
  discountType: DiscountType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  discountValue: number;

  @Type(() => Date)
  @IsDate()
  startsAt: Date;

  @Type(() => Date)
  @IsDate()
  endsAt: Date;
}

export class UpdateDealDto extends PartialType(CreateDealDto) {
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}
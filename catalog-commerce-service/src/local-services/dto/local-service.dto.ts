import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { OpeningHourDto } from '../../shop/dto/shop.dto.js';


/* ---------------- Query ---------------- */

export class ServicesDto {
  // ?q=repair  (search in service name)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  q?: string;

  // ?category=<categoryId>
  @IsOptional()
  @IsMongoId()
  category?: string;

  // ?city=Bareilly  (services that come to this city)
  @IsOptional()
  @IsString()
  @MaxLength(60)
  city?: string;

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

export class VendorServicesDto {
  @IsOptional()
  @IsIn(['draft', 'active', 'archived'])
  status?: string;
}

/* ---------------- Body ---------------- */

export class IncludedItemDto {
  @IsString()
  @MaxLength(100)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  text?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;
}

export class CreateServiceDto {
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  // only lowercase letters, numbers and dashes: "ac-repair-bareilly"
  @IsString()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug can have only lowercase letters, numbers and dashes',
  })
  slug: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string;

  @IsMongoId()
  categoryId: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  features?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => IncludedItemDto)
  includes?: IncludedItemDto[];

  // minutes, e.g. 60
  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(1440)
  durationMinutes: number;

  // minor units: 49900 = INR 499.00
  @Type(() => Number)
  @IsInt()
  @Min(0)
  startingPrice: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUrl({ require_tld: false }, { each: true })
  images?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(21) // up to 3 slots per day
  @ValidateNested({ each: true })
  @Type(() => OpeningHourDto)
  workingHours?: OpeningHourDto[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @IsString({ each: true })
  serviceCities: string[];
}

// All fields optional. The slug is fixed after creation because it is used in URLs.
export class UpdateServiceDto extends PartialType(OmitType(CreateServiceDto, ['slug'] as const)) {
  // The vendor publishes with { "status": "active" }
  @IsOptional()
  @IsIn(['draft', 'active', 'archived'])
  status?: string;
}
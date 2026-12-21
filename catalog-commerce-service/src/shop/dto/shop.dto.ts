import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsMongoId,
  IsNumber,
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

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/; // 00:00 to 23:59

/* ---------------- Query ---------------- */

export class ShopsDto {
  // ?q=sharma  (search in shop name)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  q?: string;

  // ?category=<categoryId>
  @IsOptional()
  @IsMongoId()
  category?: string;

  // ?city=Bareilly
  @IsOptional()
  @IsString()
  @MaxLength(60)
  city?: string;

  // ?verified=true  (only verified shops)
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  verified?: boolean;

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

export class VendorListShopsDto {
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}

export class NearbyShopsDto {
  // ?latitude=28.36&longitude=79.43
  @IsLatitude()
  latitude: string;

  @IsLongitude()
  longitude: string;

  // search radius in km (default 5, max 50)
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(50)
  radiusKm: number = 5;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;
}

/* ---------------- Body ---------------- */

export class AddressDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  line1: string;

  @IsString()
  @MaxLength(60)
  city: string;

  @IsString()
  @MaxLength(60)
  region: string;

  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'postalCode must be a 6 digit PIN code' })
  postalCode: string;

  @IsOptional()
  @IsString()
  @MaxLength(2)
  country?: string;
}

export class OpeningHourDto {
  // 0 = Sunday ... 6 = Saturday
  @IsInt()
  @Min(0)
  @Max(6)
  day: number;

  @Matches(TIME, { message: 'open must look like 09:00' })
  open: string;

  @Matches(TIME, { message: 'close must look like 21:00' })
  close: string;
}

export class CreateShopDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  // only lowercase letters, numbers and dashes: "sharma-electronics"
  @IsString()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug can have only lowercase letters, numbers and dashes',
  })
  slug: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsMongoId()
  categoryId: string;

  @ValidateNested()
  @Type(() => AddressDto)
  address: AddressDto;

  // Shop position on the map (we convert it to GeoJSON ourselves)
  @IsLatitude()
  latitude: number;

  @IsLongitude()
  longitude: number;

  @IsOptional()
  @IsUrl({ require_tld: false })
  logoUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  coverUrl?: string;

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
  openingHours?: OpeningHourDto[];

  @IsOptional()
  @IsString()
  @MaxLength(50)
  deliveryEstimate?: string;
}

// All fields optional. The slug is fixed after creation because it is used in URLs.
export class UpdateShopDto extends PartialType(OmitType(CreateShopDto, ['slug'] as const)) {
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}

// Only admins can change these two
export class AdminUpdateShopDto {
  @IsOptional()
  @IsIn(['pending', 'verified', 'rejected'])
  verificationStatus?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}

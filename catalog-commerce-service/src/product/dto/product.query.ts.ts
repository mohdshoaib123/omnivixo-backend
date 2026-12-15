import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsBoolean,
  IsArray,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

const PRODUCT_SORT_OPTIONS = [
  "relevance",
  "popularity",
  "price-low",
  "price-high",
  "newest",
  "name-asc",
  "name-desc",
] as const;

function normalizeStringList(value: unknown): unknown {
  if (value === undefined || value === null) return value;
  const values = Array.isArray(value) ? value : [value];
  return values.flatMap((entry) =>
    typeof entry === "string"
      ? entry
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [entry],
  );
}

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  q?: string;
}

export class ProductQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Transform(({ value }) => normalizeStringList(value))
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  category?: string[];

  @IsOptional()
  @Transform(({ value }) => normalizeStringList(value))
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  brand?: string[];

  @IsOptional()
  @IsMongoId()
  shop?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  minimumRating?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  minimumDiscount?: number;

  @IsOptional()
  @IsIn(["in-stock", "out-of-stock"])
  availability?: "in-stock" | "out-of-stock";

  @IsOptional()
  @IsIn(["true", "false"])
  featured?: "true" | "false";

  @IsOptional()
  @IsIn(PRODUCT_SORT_OPTIONS)
  sort?: (typeof PRODUCT_SORT_OPTIONS)[number];
}

export class CategoryQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(["product", "service"])
  kind?: "product" | "service";
}

export class ShopQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsIn(["name-asc", "name-desc", "newest"])
  sort?: "name-asc" | "name-desc" | "newest";

  @IsOptional()
  @IsIn(["true", "false"])
  featured?: "true" | "false";

  @IsOptional()
  @IsLatitude()
  lat?: string;

  @IsOptional()
  @IsLongitude()
  lng?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(50_000)
  radiusMeters?: number;
}

export class NearbyShopsQueryDto extends PaginationQueryDto {
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsIn(["true", "false"])
  featured?: "true" | "false";

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(50_000)
  radiusMeters = 10_000;
}

export class ServiceQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  category?: string;

  @IsOptional()
  @IsIn(["newest", "name-asc", "name-desc", "popularity"])
  sort?: "newest" | "name-asc" | "name-desc" | "popularity";

  @IsOptional()
  @IsIn(["true", "false"])
  featured?: "true" | "false";

  @IsOptional()
  @Transform(({ value }) =>
    value === "true" ? true : value === "false" ? false : value,
  )
  @IsBoolean()
  availableToday?: boolean;
}

export class CatalogSearchQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  q!: string;
}

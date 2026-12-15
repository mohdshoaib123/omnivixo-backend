import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { CatalogIdParamsDto } from "./product.params.dto.js";
import { ProductQueryDto } from "./product.query.ts.js";





export class ProductsQueryDto extends ProductQueryDto {}

export class ProductIdDto extends CatalogIdParamsDto {}

const PRODUCT_STATUSES = ["draft", "active", "archived", "moderated"] as const;

export class VendorProductsQueryDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page = 1;

  @Type(() => Number)
  @IsOptional()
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

  @IsOptional()
  @IsIn(PRODUCT_STATUSES)
  status?: (typeof PRODUCT_STATUSES)[number];
}

export class ProductMediaDto {
  @IsUrl({ require_protocol: true })
  @MaxLength(2048)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  alt = "";

  @IsOptional()
  @IsIn(["image", "video"])
  kind: "image" | "video" = "image";
}

export class CreateProductDto {
  @IsMongoId()
  shopId!: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  name!: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(5000)
  description = "";

  @IsMongoId()
  categoryId!: string;

  @IsOptional()
  @IsMongoId()
  brandId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ProductMediaDto)
  media: ProductMediaDto[] = [];
}

export class UpdateProductDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  name?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsMongoId()
  categoryId?: string;

  @IsOptional()
  @IsMongoId()
  brandId?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ProductMediaDto)
  media?: ProductMediaDto[];

  @IsOptional()
  @IsIn(["draft", "active", "archived"])
  status?: "draft" | "active" | "archived";
}

export class ProductIdParamsDto {
  @IsMongoId()
  productId!: string;
}

export class ProductVariantIdParamsDto extends ProductIdParamsDto {
  @IsMongoId()
  variantId!: string;
}

export class ProductPriceDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  amount!: number;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[A-Z]{3}$/)
  currency = "INR";
}

export class CreateProductVariantDto {
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/^[A-Z0-9._-]+$/)
  sku!: string;

  @IsOptional()
  @IsObject()
  attributes: Record<string, unknown> = {};

  @ValidateNested()
  @Type(() => ProductPriceDto)
  price!: ProductPriceDto;

  @IsOptional()
  @IsIn(["active", "inactive"])
  status: "active" | "inactive" = "active";
}

export class UpdateProductVariantDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/^[A-Z0-9._-]+$/)
  sku?: string;

  @IsOptional()
  @IsObject()
  attributes?: Record<string, unknown>;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProductPriceDto)
  price?: ProductPriceDto;

  @IsOptional()
  @IsIn(["active", "inactive"])
  status?: "active" | "inactive";
}

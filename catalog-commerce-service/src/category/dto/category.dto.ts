
import {
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Transform, Type } from "class-transformer";


const Trim = () =>
  Transform(({ value }) => (typeof value === "string" ? value.trim() : value));

export class CategoriesDto {
  // ?kind=product  or  ?kind=service
  @IsOptional()
  @IsIn(['product', 'service'])
kind!: "product" | "service";
}

export class CreateCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  // only lowercase letters, numbers and dashes: "mens-shoes"
  @IsString()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug can have only lowercase letters, numbers and dashes',
  })
  slug: string;

  @IsIn(['product', 'service'])
  kind: "product" | "service";

  @IsOptional()
  @IsMongoId()
  parentId?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}





export class UpdateCategoryDto {
  @IsOptional() @Trim() @IsString() @MinLength(1) @MaxLength(100)
  name?: string;

  @IsOptional() @IsString() @MaxLength(120)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: "slug can have lowercase letters, numbers and hyphens" })
  slug?: string;

  @IsOptional() @IsMongoId()
  parentId?: string | null;

  @IsOptional() @IsUrl({ require_protocol: true })
  imageUrl?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  sortOrder?: number;

  @IsOptional() @IsIn(["active", "inactive"])
  status?: "active" | "inactive";
}

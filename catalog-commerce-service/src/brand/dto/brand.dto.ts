import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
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

export class BrandsDto {
  // ?q=bo  (search in brand name)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  q?: string;
}

export class CreateBrandDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  // only lowercase letters, numbers and dashes: "boat-audio"
  @IsString()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug can have only lowercase letters, numbers and dashes',
  })
  slug: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  logoUrl?: string;
}

export class UpdateBrandDto extends PartialType(CreateBrandDto) {
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}
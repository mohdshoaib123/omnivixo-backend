import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class SearchDto {
  // ?q=headphones   (what the customer typed)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'Type at least 2 characters to search' })
  @MaxLength(50)
  q: string;

  // ?type=products  -> search only one group (used by the "Products / Shops / Services" tabs)
  // no type         -> search all three groups
  @IsOptional()
  @IsIn(['products', 'shops', 'services'])
  type?: 'products' | 'shops' | 'services';

  // page and limit apply to EACH group
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}
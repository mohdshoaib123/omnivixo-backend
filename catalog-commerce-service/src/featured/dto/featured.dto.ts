
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
 
export enum FeaturedType {
  Products = 'products',
  Shops = 'shops',
  Services = 'services',
}
 
export class FeaturedDto {
  // ?limit=8  -> how many items in EACH section
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit: number = 8;
}
 
export class SetFeaturedDto {
  @IsBoolean()
  featured: boolean;
}
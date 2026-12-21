import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class SetStockDto {
  // The NEW stock number (not "add 5"). 0 means out of stock.
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  availableQuantity: number;
}

export class InventoryDto {
  // ?maxQuantity=5  -> only variants with 5 or less in stock (low stock report)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxQuantity?: number;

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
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
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { RETURN_TYPES, ReturnType } from './schemas/return-request.schema';

export class CancelOrderDto {
  // Why is the customer cancelling? (optional)
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class ReturnItemDto {
  // Which order line (the variant that was bought)
  @IsMongoId()
  variantId: string;

  // How many units
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  quantity: number;
}

export class CreateReturnDto {
  @IsIn(RETURN_TYPES)
  type: ReturnType;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ReturnItemDto)
  items: ReturnItemDto[];

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  reason: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
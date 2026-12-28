
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateTaxRuleDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  // "*" (everywhere) or a 2 letter country code like "IN"
  @Matches(/^(\*|[A-Z]{2})$/, { message: 'regionCode must be * or a 2 letter country code like IN' })
  regionCode: string;

  @IsOptional()
  @IsMongoId()
  categoryId?: string;

  // 1800 = 18%
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  rateBasisPoints: number;

  @IsOptional()
  @IsBoolean()
  taxInclusive?: boolean;

  @IsOptional()
  @IsIn(['merchandise', 'delivery'])
  appliesTo?: string;

  @Type(() => Date)
  @IsDate()
  startsAt: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endsAt?: Date;
}

export class UpdateTaxRuleDto extends PartialType(CreateTaxRuleDto) {
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}

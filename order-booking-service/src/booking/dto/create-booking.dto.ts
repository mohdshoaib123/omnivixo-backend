import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class InlineBookingAddressDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @Matches(/^[6-9]\d{9}$/, { message: 'phone must be a 10-digit Indian mobile number' })
  phone!: string;

  @IsString()
  @MinLength(5)
  line1!: string;

  @IsOptional()
  @IsString()
  line2?: string;

  @IsString()
  @MinLength(2)
  city!: string;

  @IsOptional()
  @IsString()
  region?: string;

  @Matches(/^\d{6}$/, { message: 'postalCode must be 6 digits' })
  postalCode!: string;
}

export class CreateBookingDto {
  @IsString()
  serviceId!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @IsString()
  slotId!: string;

  @IsOptional()
  @IsString()
  addressId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => InlineBookingAddressDto)
  addressSnapshot?: InlineBookingAddressDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  quantity?: number;
}

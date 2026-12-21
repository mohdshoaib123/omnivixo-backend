import { PartialType } from '@nestjs/mapped-types';
import {
  IsBoolean,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export const MAX_ADDRESSES = 10;

export class CreateAddressDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  label?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  recipient: string;

  // Indian mobile number: 10 digits starting with 6, 7, 8 or 9
  @Matches(/^[6-9][0-9]{9}$/, { message: 'phone must be a 10 digit mobile number' })
  phone: string;

  @IsString()
  @MinLength(3)
  @MaxLength(200)
  line1: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  line2?: string;

  @IsString()
  @MaxLength(60)
  city: string;

  @IsString()
  @MaxLength(60)
  region: string;

  @Matches(/^[0-9]{6}$/, { message: 'postalCode must be a 6 digit PIN code' })
  postalCode: string;

  @IsOptional()
  @IsString()
  @MaxLength(2)
  country?: string;

  // Send BOTH latitude and longitude, or none
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateAddressDto extends PartialType(CreateAddressDto) {}
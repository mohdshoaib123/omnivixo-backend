import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class AnalyticsQueryDto {
  @IsOptional()
  @IsIn(['7d', '30d', '90d', '1y'])
  period?: string = '30d';

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @IsIn(['day', 'week', 'month', 'category'])
  groupBy?: string = 'day';
}

export class ReportsQueryDto {
  @IsOptional()
  @IsIn(['revenue', 'orders', 'vendors', 'categories', 'payouts'])
  report?: string = 'revenue';

  @IsOptional()
  @IsString()
  period?: string = '30d';

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class AuditLogQueryDto {
  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @IsString()
  user?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  module?: string;

  @IsOptional()
  @IsIn(['Info', 'Warning', 'Error', 'Critical'])
  severity?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class GeneralSettingsDto {
  @IsString()
  marketplaceName!: string;

  @IsEmail()
  supportEmail!: string;

  @IsString()
  contactPhone!: string;

  @IsString()
  currency!: string;

  @IsString()
  timezone!: string;

  @IsString()
  orderPrefix!: string;
}

export class CommissionSettingsDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  productCommission!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  serviceCommission!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPayoutThreshold!: number;

  @IsString()
  payoutCycle!: string;

  @IsBoolean()
  autoPayout!: boolean;
}

export class GatewaySettingsDto {
  @IsBoolean()
  razorpayEnabled!: boolean;

  @IsBoolean()
  stripeEnabled!: boolean;

  @IsBoolean()
  codEnabled!: boolean;

  @IsBoolean()
  upiAutoVerify!: boolean;
}

export class KycSettingsDto {
  @IsBoolean()
  autoApproveVendors!: boolean;

  @IsBoolean()
  requireGstin!: boolean;

  @IsBoolean()
  requirePan!: boolean;

  @IsBoolean()
  requireBankProof!: boolean;

  @IsBoolean()
  requireServiceLicense!: boolean;
}

export class UpdatePlatformSettingsDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => GeneralSettingsDto)
  generalSettings?: GeneralSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => CommissionSettingsDto)
  commissionSettings?: CommissionSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => GatewaySettingsDto)
  gatewaySettings?: GatewaySettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => KycSettingsDto)
  kycSettings?: KycSettingsDto;
}
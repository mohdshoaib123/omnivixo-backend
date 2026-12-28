import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateUserStatusDto {
  @IsIn(['active', 'suspended', 'disabled'])
  status!: 'active' | 'suspended' | 'disabled';

  @IsOptional()
  @IsString()
  @MinLength(3)
  reason?: string;
}
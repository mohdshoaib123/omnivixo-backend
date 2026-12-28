import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AssignProviderDto {
  @IsString()
  bookingId!: string;

  @IsString()
  providerId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

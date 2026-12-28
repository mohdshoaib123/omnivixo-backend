import { IsOptional, IsString, Matches } from 'class-validator';

export class RescheduleBookingDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @IsString()
  slotId!: string;

  @IsOptional()
  @IsString()
  note?: string;
}

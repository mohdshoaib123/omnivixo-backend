import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { BookingAssignmentStatus } from '../../common/constants/booking-delivery.constants';

export class ListAssignmentsQueryDto {
  @IsOptional()
  @IsEnum(BookingAssignmentStatus)
  status?: BookingAssignmentStatus;

  @IsOptional()
  @IsString()
  providerId?: string;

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

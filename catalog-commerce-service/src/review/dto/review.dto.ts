
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type{ ReviewStatus, ReviewTargetType } from '../schema/review.schema.js';
 
/* ---------------- Query ---------------- */
 
export class ReviewsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}
 
export class AdminListReviewsDto extends ReviewsDto {
  // ?status=pending  (default is pending, so moderators see the queue first)
  @IsOptional()
  @IsIn(['pending', 'published', 'rejected'])
  status?: ReviewStatus;
}
 
/* ---------------- Body ---------------- */
 
export class CreateReviewDto {
  @IsIn(['product', 'shop', 'service'])
  targetType: ReviewTargetType;
 
  @IsMongoId()
  targetId: string;
 
  // Optional proof of purchase
  @IsOptional()
  @IsMongoId()
  orderId?: string;
 
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;
 
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;
 
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  text: string;
 
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @IsUrl({ require_tld: false }, { each: true })
  images?: string[];
}
 
export class ModerateReviewDto {
  @IsIn(['published', 'rejected'])
  status: string;
}
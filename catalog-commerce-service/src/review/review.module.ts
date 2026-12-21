import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Review, ReviewSchema } from './schema/review.schema.js';
import { ReviewsService } from './review.service.js';
import { AdminReviewsController, CustomerReviewsController, ReviewsController } from './review.controller.js';


@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: Review.name, schema: ReviewSchema }],
      
    ),
  ],
  controllers: [
    ReviewsController,
    CustomerReviewsController,
    AdminReviewsController,
  ],
  providers: [ReviewsService],
  exports: [ReviewsService,MongooseModule], // products/shops/services can show the rating summary
})
export class ReviewsModule {}

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Review, ReviewStatus, ReviewTargetType } from './schema/review.schema.js';
import { AdminListReviewsDto, CreateReviewDto, ModerateReviewDto, ReviewsDto } from './dto/review.dto.js';



const TARGET_COLLECTION: Record<ReviewTargetType, string> = {
  product: 'products',
  shop: 'shops',
  service: 'services',
};

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name)
    private readonly Reviews: Model<Review>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  // Public: published reviews + rating summary
  async getReviews(
    targetType: ReviewTargetType,
    targetId: string,
    query: ReviewsDto,
  ) {
    const filter = { targetType, targetId, status: 'published' as const };
    const skip = (query.page - 1) * query.limit;

    const [items, total, summary] = await Promise.all([
      this.Reviews.find(filter)
        .select('-authorId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.Reviews.countDocuments(filter),
      this.getSummary(targetType, targetId),
    ]);

    return { summary, items, page: query.page, limit: query.limit, total };
  }

  // Average rating, total count and stars breakdown
  async getSummary(targetType: ReviewTargetType, targetId: string) {
    const rows = await this.Reviews.aggregate<{ _id: number; count: number }>([
      {
        $match: {
          targetType,
          targetId: new Types.ObjectId(targetId),
          status: 'published',
        },
      },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);

    const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let count = 0;
    let starsTotal = 0;

    for (const row of rows) {
      breakdown[row._id] = row.count;
      count += row.count;
      starsTotal += row._id * row.count;
    }

    const average = count ? Math.round((starsTotal / count) * 10) / 10 : 0;
    return { average, count, breakdown };
  }

  // Customer: write a review (starts as pending)
  async createReview(authorId: string, dto: CreateReviewDto) {
    const collection = TARGET_COLLECTION[dto.targetType as ReviewTargetType];
    if (!collection) {
      throw new BadRequestException('Unknown target type');
    }

    const exists = await this.connection
      .collection(collection)
      .countDocuments({ _id: new Types.ObjectId(dto.targetId) }, { limit: 1 });

    if (!exists) {
      throw new NotFoundException(`${dto.targetType} not found`);
    }

    try {
      return await this.Reviews.create({ ...dto, authorId, status: 'pending' });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('You have already reviewed this item');
      }
      throw error;
    }
  }

  // Customer: own reviews
  async getMyReviews(authorId: string, query: ReviewsDto) {
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      this.Reviews.find({ authorId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.Reviews.countDocuments({ authorId }),
    ]);

    return { items, page: query.page, limit: query.limit, total };
  }

  // Customer: delete own review
  async removeReview(authorId: string, reviewId: string): Promise<void> {
    const result = await this.Reviews.deleteOne({ _id: reviewId, authorId });
    if (result.deletedCount === 0) {
      throw new NotFoundException('Review not found');
    }
  }

  // Admin: moderation queue (default: pending)
  async getReviewsForModeration(query: AdminListReviewsDto) {
    const status: ReviewStatus = query.status ?? 'pending';
  const filter = { status };
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      this.Reviews.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.Reviews.countDocuments(filter),
    ]);

    return { items, page: query.page, limit: query.limit, total };
  }

  // Admin: approve or reject
  async updateReviewModeration(reviewId: string, dto: ModerateReviewDto) {
    const review = await this.Reviews.findByIdAndUpdate(
      reviewId,
      { status: dto.status },
      { new: true },
    ).lean();

    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return review;
  }
}
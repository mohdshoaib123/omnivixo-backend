import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, FilterQuery, Model, Types } from 'mongoose';
import { DATABASES } from '@app/persistence';
import { Review, ReviewTargetType } from './review.schema';
import {
  AdminListReviewsDto,
  CreateReviewDto,
  ListReviewsDto,
  ModerateReviewDto,
} from './review.dto';

// Which collection holds each kind of target
const TARGET_COLLECTION: Record<ReviewTargetType, string> = {
  product: 'products',
  shop: 'shops',
  service: 'services',
};

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name, DATABASES.catalogCommerce)
    private readonly reviews: Model<Review>,

    // Used only to check that the product/shop/service exists
    @InjectConnection(DATABASES.catalogCommerce)
    private readonly connection: Connection,
  ) {}

  /* ================================================================ */
  /* Public                                                            */
  /* ================================================================ */

  /**
   * Published reviews of one product/shop/service
   * together with the rating summary (average, count, stars breakdown).
   */
  async listPublished(
    targetType: ReviewTargetType,
    targetId: string,
    query: ListReviewsDto,
  ) {
    const filter: FilterQuery<Review> = {
      targetType,
      targetId,
      status: 'published',
    };
    const skip = (query.page - 1) * query.limit;

    const [items, total, summary] = await Promise.all([
      this.reviews
        .find(filter)
        .select('-authorId') // do not expose the author's account id
        .sort({ createdAt: -1 }) // newest first
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.reviews.countDocuments(filter),
      this.getSummary(targetType, targetId),
    ]);

    return { summary, items, page: query.page, limit: query.limit, total };
  }

  /** Average rating, total count and how many reviews per star. */
  async getSummary(targetType: ReviewTargetType, targetId: string) {
    const rows = await this.reviews.aggregate<{ _id: number; count: number }>([
      {
        $match: {
          targetType,
          targetId: new Types.ObjectId(targetId),
          status: 'published',
        },
      },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);

    // Start with zero for every star, then fill from the database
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

  /* ================================================================ */
  /* Customer                                                          */
  /* ================================================================ */

  /** Write a review. It starts as "pending" until a moderator approves it. */
  async create(authorId: string, dto: CreateReviewDto) {
    await this.assertTargetExists(dto.targetType as ReviewTargetType, dto.targetId);

    // NOTE: dto.orderId is stored but not verified here, because orders
    // live in the Order service. Verify "delivered order" via an API/event call.

    try {
      return await this.reviews.create({
        ...dto,
        authorId,
        status: 'pending',
      });
    } catch (error: any) {
      // 11000 = duplicate key: this customer already reviewed this target
      if (error?.code === 11000) {
        throw new ConflictException('You have already reviewed this item');
      }
      throw error;
    }
  }

  /** The logged-in customer's own reviews (any status). */
  async listOwn(authorId: string, query: ListReviewsDto) {
    const filter: FilterQuery<Review> = { authorId };
    return this.paginate(filter, query);
  }

  /** Customer can delete only their own review. */
  async removeOwn(authorId: string, reviewId: string): Promise<void> {
    const result = await this.reviews.deleteOne({ _id: reviewId, authorId });
    if (result.deletedCount === 0) {
      throw new NotFoundException('Review not found');
    }
  }

  /* ================================================================ */
  /* Admin (moderation)                                                */
  /* ================================================================ */

  /** Moderation queue. Default shows pending reviews. */
  listForModeration(query: AdminListReviewsDto) {
    const filter: FilterQuery<Review> = { status: query.status ?? 'pending' };
    return this.paginate(filter, query);
  }

  /** Approve (published) or reject a review. */
  async moderate(reviewId: string, dto: ModerateReviewDto) {
    const review = await this.reviews
      .findByIdAndUpdate(reviewId, { status: dto.status }, { new: true })
      .lean();

    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return review;
  }

  /* ================================================================ */
  /* Helpers                                                           */
  /* ================================================================ */

  private async assertTargetExists(
    targetType: ReviewTargetType,
    targetId: string,
  ): Promise<void> {
    const collection = TARGET_COLLECTION[targetType];
    if (!collection) {
      throw new BadRequestException('Unknown target type');
    }

    const count = await this.connection
      .collection(collection)
      .countDocuments({ _id: new Types.ObjectId(targetId) }, { limit: 1 });

    if (count === 0) {
      throw new NotFoundException(`${targetType} not found`);
    }
  }

  private async paginate(filter: FilterQuery<Review>, query: ListReviewsDto) {
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      this.reviews
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.reviews.countDocuments(filter),
    ]);

    return { items, page: query.page, limit: query.limit, total };
  }
}
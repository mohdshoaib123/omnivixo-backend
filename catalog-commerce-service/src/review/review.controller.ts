import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@app/common';
import { ParseObjectIdPipe } from '../parse-object-id.pipe';
import { ReviewsService } from './reviews.service';
import {
  AdminListReviewsDto,
  CreateReviewDto,
  ListReviewsDto,
  ModerateReviewDto,
} from './review.dto';

/* ------------------------------------------------------------------ */
/* Public: published reviews + rating summary, no login needed         */
/* ------------------------------------------------------------------ */
@Controller('catalog')
export class PublicReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  // GET /catalog/products/:id/reviews
  @Get('products/:id/reviews')
  productReviews(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: ListReviewsDto,
  ) {
    return this.reviews.listPublished('product', id, query);
  }

  // GET /catalog/shops/:id/reviews
  @Get('shops/:id/reviews')
  shopReviews(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: ListReviewsDto,
  ) {
    return this.reviews.listPublished('shop', id, query);
  }

  // GET /catalog/services/:id/reviews
  @Get('services/:id/reviews')
  serviceReviews(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: ListReviewsDto,
  ) {
    return this.reviews.listPublished('service', id, query);
  }
}

/* ------------------------------------------------------------------ */
/* Customer: write and manage own reviews                              */
/* These routes are my proposal, they are not in your spec yet.        */
/* ------------------------------------------------------------------ */
@Controller('reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class CustomerReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  // POST /reviews
  @Post()
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateReviewDto) {
    return this.reviews.create(userId, dto);
  }

  // GET /reviews/mine
  @Get('mine')
  mine(@CurrentUser('sub') userId: string, @Query() query: ListReviewsDto) {
    return this.reviews.listOwn(userId, query);
  }

  // DELETE /reviews/:id
  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser('sub') userId: string,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.reviews.removeOwn(userId, id);
  }
}

/* ------------------------------------------------------------------ */
/* Admin: moderation                                                   */
/* ------------------------------------------------------------------ */
@Controller('admin/catalog/reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  // GET /admin/catalog/reviews?status=pending
  @Get()
  list(@Query() query: AdminListReviewsDto) {
    return this.reviews.listForModeration(query);
  }

  // PATCH /admin/catalog/reviews/:id   body: { "status": "published" }
  @Patch(':id')
  moderate(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ModerateReviewDto,
  ) {
    return this.reviews.moderate(id, dto);
  }
}
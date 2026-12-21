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
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminListReviewsDto, CreateReviewDto, ReviewsDto, ModerateReviewDto } from './dto/review.dto.js';
import { ReviewsService } from './review.service.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type{ AuthenticatedRequest } from '../common/types/auth.type.js';


/* ------------------------------------------------------------------ */
/* Public: published reviews + rating summary, no login needed         */
/* ------------------------------------------------------------------ */
@Controller('catalog')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // GET /catalog/products/:id/reviews
  @Get('products/:id/reviews')
  productReviews(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: ReviewsDto,
  ) {
    return this.reviewsService.getReviews('product', id, query);
  }

  // GET /catalog/shops/:id/reviews
  @Get('shops/:id/reviews')
  shopReviews(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: ReviewsDto,
  ) {
    return this.reviewsService.getReviews('shop', id, query);
  }

  // GET /catalog/services/:id/reviews
  @Get('services/:id/reviews')
  serviceReviews(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: ReviewsDto,
  ) {
    return this.reviewsService.getReviews('service', id, query);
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
  constructor(private readonly reviewsService: ReviewsService) {}

  // POST /reviews
  @Post()
  createReview(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateReviewDto
  ) {
    return this.reviewsService.createReview(req.user.sub, dto);
  }

  // GET /reviews/mine
  @Get('mine')
  getMyReviews(@Req() req: AuthenticatedRequest, @Query() query: ReviewsDto) {
    return this.reviewsService.getMyReviews(req.user.sub, query);
  }

  // DELETE /reviews/:id
  @Delete(':id')
  @HttpCode(204)
  removeReview(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.reviewsService.removeReview(req.user.sub, id);
  }
}

/* ------------------------------------------------------------------ */
/* Admin: moderation                                                   */
/* ------------------------------------------------------------------ */
@Controller('admin/catalog/reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // GET /admin/catalog/reviews?status=pending
  @Get()
  	getReviewsForModeration(@Query() query: AdminListReviewsDto) {
    return this.reviewsService.getReviewsForModeration(query);
  }

  // PATCH /admin/catalog/reviews/:id   body: { "status": "published" }
  @Patch(':id')
 updateReviewModeration(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ModerateReviewDto,
  ) {
    return this.reviewsService.updateReviewModeration(id, dto);
  }
}
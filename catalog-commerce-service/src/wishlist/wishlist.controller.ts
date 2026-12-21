import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { WishlistService } from './wishlist.service.js';
import type{ AuthenticatedRequest } from '../common/types/auth.type.js';
import { ReplaceWishlistDto } from './dto/wishlist.dto.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';

/* Customer only: every route works on the logged-in customer's own wishlist */
@Controller('wishlist')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  // GET /wishlist
  @Get()
  get(@Req() request: AuthenticatedRequest) {
    return this.wishlist.getWishlist(request.user.sub);
  }

  // PUT /wishlist   body: { "productIds": ["...", "..."] }   ([] clears it)
  @Put()
  replace(@Req() request: AuthenticatedRequest, @Body() dto: ReplaceWishlistDto) {
    return this.wishlist.replace(request.user.sub, dto);
  }

  // POST /wishlist/products/:productId
  @Post('products/:productId')
  add(
    @Req() request: AuthenticatedRequest,
    @Param('productId', ParseObjectIdPipe) productId: string,
  ) {
    return this.wishlist.add(request.user.sub, productId);
  }

  // DELETE /wishlist/products/:productId
  @Delete('products/:productId')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('productId', ParseObjectIdPipe) productId: string,
  ) {
    return this.wishlist.remove(request.user.sub, productId);
  }
}
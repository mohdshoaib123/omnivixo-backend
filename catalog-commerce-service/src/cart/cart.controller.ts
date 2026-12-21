import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CartService } from './cart.service.js';
import type{ AuthenticatedRequest } from '../common/types/auth.type.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { AddToCartDto, UpdateCartItemDto } from './schema/cart.schema.js';


/* Customer only: every route works on the logged-in customer's own cart */
@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class CartController {
  constructor(private readonly cart: CartService) {}

  // GET /cart
  @Get()
  get(@Req() request: AuthenticatedRequest,) {
    return this.cart.getCart(request.user.sub);
  }

  // POST /cart/items   body: { "variantId": "...", "quantity": 1 }
  @Post('items')
  add(@Req() request: AuthenticatedRequest, @Body() dto: AddToCartDto) {
    return this.cart.addItem(request.user.sub, dto);
  }

  // PATCH /cart/items/:variantId   body: { "quantity": 3 }
  @Patch('items/:variantId')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('variantId', ParseObjectIdPipe) variantId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cart.updateItem(request.user.sub, variantId, dto);
  }

  // DELETE /cart/items/:variantId
  @Delete('items/:variantId')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('variantId', ParseObjectIdPipe) variantId: string,
  ) {
    return this.cart.removeItem(request.user.sub, variantId);
  }

  // DELETE /cart   (empty the whole cart)
  @Delete()
  @HttpCode(204)
  clear(@Req() request: AuthenticatedRequest) {
    return this.cart.clear(request.user.sub);
  }
}
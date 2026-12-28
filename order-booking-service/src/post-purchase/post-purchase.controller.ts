import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@app/common';
import { ParseObjectIdPipe } from '../parse-object-id.pipe';
import { CancelOrderDto, CreateReturnDto } from './post-purchase.dto';
import { PostPurchaseService } from './post-purchase.service';

/* Customer only: every route works on the logged-in customer's own orders */
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class PostPurchaseController {
  constructor(private readonly postPurchase: PostPurchaseService) {}

  // POST /orders/:id/cancel      body: { "reason": "ordered by mistake" }  (reason is optional)
  @Post('orders/:id/cancel')
  @HttpCode(200)
  cancel(
    @CurrentUser('sub') customerId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: CancelOrderDto,
  ) {
    return this.postPurchase.cancel(customerId, id, dto);
  }

  // POST /orders/:id/returns
  // body: { "type": "return", "items": [{ "variantId": "...", "quantity": 1 }], "reason": "damaged" }
  @Post('orders/:id/returns')
  createReturn(
    @CurrentUser('sub') customerId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: CreateReturnDto,
  ) {
    return this.postPurchase.createReturn(customerId, id, dto);
  }

  // GET /orders/:id/returns   (my proposal, not in your spec)
  @Get('orders/:id/returns')
  listForOrder(
    @CurrentUser('sub') customerId: string,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.postPurchase.listForOrder(customerId, id);
  }

  // GET /returns/:id   (my proposal, not in your spec)
  @Get('returns/:id')
  getOne(
    @CurrentUser('sub') customerId: string,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.postPurchase.getOwn(customerId, id);
  }
}
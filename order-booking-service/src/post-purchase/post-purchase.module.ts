import { Module } from '@nestjs/common';
import { PostPurchaseController } from './post-purchase.controller.js';
import { PostPurchaseService } from './post-purchase.service.js';

@Module({
  controllers: [PostPurchaseController],
  providers: [PostPurchaseService]
})
export class PostPurchaseModule {}

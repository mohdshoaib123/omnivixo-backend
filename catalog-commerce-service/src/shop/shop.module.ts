import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Shop, ShopSchema } from './schema/shop.schema.js';
import { AdminShopsController, ShopsController, VendorShopsController } from './shop.controller.js';
import { ShopsService } from './shop.service.js';
import { ReviewsModule } from '../review/review.module.js';



@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: Shop.name, schema: ShopSchema }],
      
    ),
    ReviewsModule, // for the rating summary on the shop page
  ],
  controllers: [ShopsController, VendorShopsController, AdminShopsController],
  providers: [ShopsService],
  exports: [ShopsService,MongooseModule],
})
export class ShopsModule {}

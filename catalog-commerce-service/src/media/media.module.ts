import { Module } from '@nestjs/common';
import { MediaController } from './media.controller.js';
import { MediaService } from './media.service.js';
import { ProductsModule } from '../product/product.module.js';
import { LocalServicesModule } from '../local-services/local-services.module.js';
import { ShopsModule } from '../shop/shop.module.js';

@Module({
  imports: [ProductsModule, ShopsModule, LocalServicesModule], // gives us the Product / Shop / LocalService models
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}

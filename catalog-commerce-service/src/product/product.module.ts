import { Module } from '@nestjs/common';
import { ProductsService } from './product.service.js';
import { ProductsController } from './product.controller.js';

@Module({
  providers: [ProductsService],
  controllers: [ProductsController]
})
export class ProductModule {}

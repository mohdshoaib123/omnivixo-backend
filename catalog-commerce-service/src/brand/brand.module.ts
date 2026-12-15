import { Module } from '@nestjs/common';
import { BrandsService } from './brand.service.js';
import { BrandsController } from './brand.controller.js';


@Module({
  providers: [BrandsService],
  controllers: [BrandsController]
})
export class BrandModule {}

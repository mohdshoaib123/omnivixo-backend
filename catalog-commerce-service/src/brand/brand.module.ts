import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Brand, BrandSchema } from './schema/brand.schema.js';
import { AdminBrandsController, BrandsController } from './brand.controller.js';
import { BrandsService } from './brand.service.js';


@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: Brand.name, schema: BrandSchema }],
      
    ),
  ],
  controllers: [BrandsController, AdminBrandsController],
  providers: [BrandsService],
  exports: [BrandsService],
})
export class BrandsModule {}
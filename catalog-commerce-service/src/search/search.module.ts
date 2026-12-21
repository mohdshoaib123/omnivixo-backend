import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema, ProductVariant, ProductVariantSchema } from '../product/schema/product.schema.js';
import { Shop, ShopSchema } from '../shop/schema/shop.schema.js';
import { LocalService, LocalServiceSchema } from '../local-services/schema/local-service.schema.js';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';


@Module({
  imports: [
    // Search only READS these collections (same service, same database)
    MongooseModule.forFeature(
      [
        { name: Product.name, schema: ProductSchema },
        { name: ProductVariant.name, schema: ProductVariantSchema },
        { name: Shop.name, schema: ShopSchema },
        { name: LocalService.name, schema: LocalServiceSchema },
      ],
    
    ),
  ],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
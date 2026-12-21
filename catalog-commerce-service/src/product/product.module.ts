import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema, ProductVariant, ProductVariantSchema } from './schema/product.schema.js';
import { Shop, ShopSchema } from '../shop/schema/shop.schema.js';
import { ProductsService } from './product.service.js';
import { ProductsController, VendorProductsController } from './product.controller.js';



@Module({
  imports: [
    // Register the models on the catalog_commerce connection
    MongooseModule.forFeature(
      [
        { name: Product.name, schema: ProductSchema },
        { name: ProductVariant.name, schema: ProductVariantSchema },
        { name: Shop.name, schema: ShopSchema }, // needed for the shop check
      ],
      
    ),
  ],
  controllers: [ProductsController, VendorProductsController],
  providers: [ProductsService],
  exports: [ProductsService,MongooseModule], // other modules (cart, checkout) can use it
})
export class ProductsModule {}
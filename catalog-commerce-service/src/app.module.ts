import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductModule } from './product/product.module.js';
import { JwtModule } from '@nestjs/jwt';
import { CategoryModule } from './category/category.module.js';
import { BrandModule } from './brand/brand.module.js';
import { ReviewModule } from './review/review.module.js';
import { ShopModule } from './shop/shop.module.js';
import { DealModule } from './deal/deal.module.js';
import { LocalServicesModule } from './local-services/local-services.module.js';
import { SearchModule } from './search/search.module.js';
import { MediaModule } from './media/media.module.js';
import { FeaturedModule } from './featured/featured.module.js';
import { NearbyModule } from './nearby/nearby.module.js';
import { InventoryModule } from './inventory/inventory.module.js';
import { CartModule } from './cart/cart.module.js';
import { WishlistModule } from './wishlist/wishlist.module.js';
import { AddressModule } from './address/address.module.js';
import { CheckoutModule } from './checkout/checkout.module.js';
import { CheckoutModule } from './tax/checkout/checkout.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }),
     
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'catalog-commerce-service',
    }),

     MongooseModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>("MONGODB_URI"),
        dbName: "catalog-commerce",
      }),
      inject: [ConfigService],
    }),
     // Auth app ka token verify karne ke liye (token banane ke liye nahi)
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      }),
    }),
     ProductModule,
     CategoryModule,
     BrandModule,
     ReviewModule,
     ShopModule,
     DealModule,
     LocalServicesModule,
     SearchModule,
     MediaModule,
     FeaturedModule,
     NearbyModule,
     InventoryModule,
     CartModule,
     WishlistModule,
     AddressModule,
     CheckoutModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

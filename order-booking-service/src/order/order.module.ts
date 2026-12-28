import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';


@Module({
  imports: [MongooseModule.forFeature(
      [{ name: Order.name, schema: OrderSchema }],
      
    ),
  ],
  controllers: [OrdersController, OrderTrackingController],
  providers: [OrdersService, CheckoutClient, OrderEvents],
  exports: [OrdersService, OrderEvents], // PostPurchaseModule uses OrderEvents
})
export class OrdersModule {}
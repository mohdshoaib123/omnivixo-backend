import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { OrderModule } from './order/order.module.js';
import { PostPurchaseModule } from './post-purchase/post-purchase.module.js';
import { BookingModule } from './booking/booking.module.js';
import { CommonModule } from './common/common.module.js';
import {
  PAYMENTS_VENDOR_FINANCE_CONNECTION,
  PLATFORM_SUPPORT_CONNECTION,
} from './common/types/common.types.js';
import { GovernanceModule } from './governance/governance.module.js';
import { AdminModule } from './admin/admin.module.js';
import { SupportContentModule } from './support-content/support-content.module.js';
import { VendorsModule } from './vendors/vendors.module.js';
import { VendorFinanceModule } from './vendor-finance/vendor-finance.module.js';
import { PaymentModule } from './payment/payment.module.js';
import { VendorModule } from './vendor/vendor.module.js';
import { VendorFinanceModule } from './vendor-finance/vendor-finance.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Agar yeh dono Mongoose connections CommonModule me already registered nahi hain toh yahan rakhein:
    MongooseModule.forRootAsync({
      connectionName: PLATFORM_SUPPORT_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('PLATFORM_SUPPORT_MONGODB_URI'),
      }),
    }),
    MongooseModule.forRootAsync({
      connectionName: PAYMENTS_VENDOR_FINANCE_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('PAYMENTS_VENDOR_MONGODB_URI'),
      }),
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      }),
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'order-booking-service',
    }),
    OrderModule,
    PostPurchaseModule,
    BookingModule,
    CommonModule,
    GovernanceModule,
    VendorsModule,
    VendorFinanceModule,
    AdminModule,
    SupportContentModule,
    VendorModule,
     PaymentsModule,
     PaymentModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
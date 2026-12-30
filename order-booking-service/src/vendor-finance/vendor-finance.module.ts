import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CommonModule } from '../common/common.module.js';
import { PAYMENTS_VENDOR_FINANCE_CONNECTION } from '../common/types/common.types.js';
import { VendorsModule } from '../vendors/vendors.module.js';
import { VendorFinanceController } from './vendor-finance.controller.js';
import { VendorFinanceService } from './vendor-finance.service.js';
import { Transaction, TransactionSchema } from './schemas/transaction.schema.js';
import {
  VendorEarning,
  VendorEarningSchema,
} from './schemas/vendor-earning.schema.js';
import {
  PayoutRequest,
  PayoutRequestSchema,
} from './schemas/payout-request.schema.js';

@Module({
  imports: [
    CommonModule,
    VendorsModule,
    MongooseModule.forFeature(
      [
        { name: Transaction.name, schema: TransactionSchema },
        { name: VendorEarning.name, schema: VendorEarningSchema },
        { name: PayoutRequest.name, schema: PayoutRequestSchema },
      ],
      PAYMENTS_VENDOR_FINANCE_CONNECTION,
    ),
  ],
  controllers: [VendorFinanceController],
  providers: [VendorFinanceService],
  exports: [VendorFinanceService,MongooseModule],
})
export class VendorFinanceModule {}
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CommonModule } from '../common/common.module.js';
import { PAYMENTS_VENDOR_FINANCE_CONNECTION } from '../common/types/common.types.js';
import { GovernanceModule } from '../governance/governance.module.js';
import { VendorFinanceModule } from '../vendor-finance/vendor-finance.module.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { PaymentsOrderClientService } from './payments-order-client.service.js';
import { Payment, PaymentSchema } from './schemas/payment.schema.js';
import {
  PaymentAttempt,
  PaymentAttemptSchema,
} from './schemas/payment-attempt.schema.js';
import { Refund, RefundSchema } from './schemas/refund.schema.js';
import {
  WebhookEvent,
  WebhookEventSchema,
} from './schemas/webhook-event.schema.js';

@Module({
  imports: [
    CommonModule,
    GovernanceModule,
    VendorFinanceModule,
    MongooseModule.forFeature(
      [
        { name: Payment.name, schema: PaymentSchema },
        { name: PaymentAttempt.name, schema: PaymentAttemptSchema },
        { name: Refund.name, schema: RefundSchema },
        { name: WebhookEvent.name, schema: WebhookEventSchema },
      ],
      PAYMENTS_VENDOR_FINANCE_CONNECTION,
    ),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, PaymentsOrderClientService],
  exports: [PaymentsService],
})
export class PaymentsModule {}

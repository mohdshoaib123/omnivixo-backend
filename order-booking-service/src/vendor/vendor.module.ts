import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CommonModule } from '../common/common.module.js';
import { PAYMENTS_VENDOR_FINANCE_CONNECTION } from '../common/types/common.types.js';
import { GovernanceModule } from '../governance/governance.module.js';
import { VendorsController } from './vendors.controller.js';
import { VendorsService } from './vendors.service.js';
import {
  VendorApplication,
  VendorApplicationSchema,
} from './schemas/vendor-application.schema.js';
import {
  VendorProfile,
  VendorProfileSchema,
} from './schemas/vendor-profile.schema.js';

@Module({
  imports: [
    CommonModule,
    GovernanceModule,
    MongooseModule.forFeature(
      [
        { name: VendorApplication.name, schema: VendorApplicationSchema },
        { name: VendorProfile.name, schema: VendorProfileSchema },
      ],
      PAYMENTS_VENDOR_FINANCE_CONNECTION,
    ),
  ],
  controllers: [VendorsController],
  providers: [VendorsService],
  exports: [VendorsService],
})
export class VendorsModule {}
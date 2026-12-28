import { Module } from '@nestjs/common';
import { CommonModule } from '../common/common.module.js';
import { GovernanceModule } from '../governance/governance.module.js';
import { VendorsModule } from '../vendors/vendors.module.js';
import { VendorFinanceModule } from '../vendor-finance/vendor-finance.module.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { AdminDomainClientService } from './admin-domain-client.service.js';

@Module({
  imports: [
    CommonModule,
    GovernanceModule,
    VendorsModule,
    VendorFinanceModule,
  ],
  controllers: [AdminController],
  providers: [AdminService, AdminDomainClientService],
})
export class AdminModule {}
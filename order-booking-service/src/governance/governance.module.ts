import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CommonModule } from '../common/common.module.js';
import { PLATFORM_SUPPORT_CONNECTION } from '../common/types/common.types.js';
import { GovernanceController } from './governance.controller.js';
import { GovernanceService } from './governance.service.js';
import { AuditLogService } from './audit-log.service.js';
import {
  PlatformSetting,
  PlatformSettingSchema,
} from './schemas/platform-setting.schema.js';
import { AuditLog, AuditLogSchema } from './schemas/audit-log.schema.js';

@Module({
  imports: [
    CommonModule,
    MongooseModule.forFeature(
      [
        { name: PlatformSetting.name, schema: PlatformSettingSchema },
        { name: AuditLog.name, schema: AuditLogSchema },
      ],
      PLATFORM_SUPPORT_CONNECTION,
    ),
  ],
  controllers: [GovernanceController],
  providers: [GovernanceService, AuditLogService],
  exports: [AuditLogService, GovernanceService],
})
export class GovernanceModule {}
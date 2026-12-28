import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../common/types/common.types.js';
import { GovernanceService } from './governance.service.js';
import { AuditLogService } from './audit-log.service.js';
import {
  AnalyticsQueryDto,
  AuditLogQueryDto,
  ReportsQueryDto,
  UpdatePlatformSettingsDto,
} from './dto/governance.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class GovernanceController {
  constructor(
    private readonly governanceService: GovernanceService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get('analytics')
  getAnalytics(@Query() query: AnalyticsQueryDto) {
    return this.governanceService.getAnalytics(query);
  }

  @Get('reports')
  getReports(@Query() query: ReportsQueryDto) {
    return this.governanceService.getReports(query);
  }

  @Get('settings')
  getSettings() {
    return this.governanceService.getSettings();
  }

  @Put('settings')
  updateSettings(
    @Body() dto: UpdatePlatformSettingsDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.governanceService.updateSettings(dto, {
      sub: req.user.sub,
      email: req.user.email,
      roles: req.user.roles,
      ip: req.ip,
    });
  }

  @Get('audit-logs')
  @Roles('super-admin')
  getAuditLogs(@Query() query: AuditLogQueryDto) {
    return this.auditLogService.query(query);
  }
}
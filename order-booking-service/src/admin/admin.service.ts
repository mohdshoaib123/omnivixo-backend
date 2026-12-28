import { Injectable } from '@nestjs/common';
import type { PaginatedResult } from '../common/types/common.types.js';
import { AdminDomainClientService } from './admin-domain-client.service.js';
import { AuditLogService } from '../governance/audit-log.service.js';
import { VendorsService } from '../vendors/vendors.service.js';
import { VendorFinanceService } from '../vendor-finance/vendor-finance.service.js';
import {
  AdminDashboardQueryDto,
  AdminOrdersQueryDto,
  AdminUsersQueryDto,
} from './dto/admin-query.dto.js';
import { UpdateUserStatusDto } from './dto/admin-action.dto.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly domainClient: AdminDomainClientService,
    private readonly auditLogService: AuditLogService,
    private readonly vendorsService: VendorsService,
    private readonly vendorFinanceService: VendorFinanceService,
  ) {}

  async getDashboard(query: AdminDashboardQueryDto, authHeader?: string) {
    const range = query.range ?? '30d';

    const [ordersSummary, vendorsSummary, paymentsSummary] = await Promise.all([
      this.domainClient.forwardGet(
        'ORDER_SERVICE_URL',
        '/internal/admin/orders-summary',
        { range },
        authHeader,
        { kpis: { totalOrders: 0 }, recentOrders: [], revenueByCategory: [] },
      ),
      this.vendorsService.getDashboardSummary(),
      this.vendorFinanceService.getDashboardSummary(range),
    ]);

    return {
      range,
      kpis: {
        ...ordersSummary.kpis,
        ...vendorsSummary.kpis,
        ...paymentsSummary,
      },
      recentOrders: ordersSummary.recentOrders ?? [],
      topVendors: vendorsSummary.topVendors ?? [],
      topProducts: [],
      revenueByCategory: ordersSummary.revenueByCategory ?? [],
    };
  }

  async getUsers(
    query: AdminUsersQueryDto,
    authHeader?: string,
  ): Promise<PaginatedResult<any> & { kpis: Record<string, number> }> {
    return this.domainClient.forwardGet(
      'IDENTITY_SERVICE_URL',
      '/internal/admin/users',
      query,
      authHeader,
      {
        items: [],
        page: query.page ?? 1,
        limit: Math.min(query.limit ?? 20, 100),
        total: 0,
        kpis: { totalUsers: 0, activeUsers: 0, verifiedUsers: 0 },
      },
    );
  }

  async updateUserStatus(
    userId: string,
    dto: UpdateUserStatusDto,
    actor: { sub: string; email: string; ip?: string; authHeader?: string },
  ) {
    const result = await this.domainClient.forwardMutation(
      'IDENTITY_SERVICE_URL',
      'PATCH',
      `/internal/admin/users/${encodeURIComponent(userId)}/status`,
      dto,
      actor.authHeader,
    );

    await this.auditLogService.record({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'Update',
      module: 'Users',
      targetType: 'User',
      targetId: userId,
      severity:
        dto.status === 'suspended' || dto.status === 'disabled'
          ? 'Warning'
          : 'Info',
      details: `Changed user status to ${dto.status}`,
      ipAddress: actor.ip,
      metadata: { status: dto.status, reason: dto.reason },
    });

    return result;
  }

  async getOrders(
    query: AdminOrdersQueryDto,
    authHeader?: string,
  ): Promise<PaginatedResult<any> & { kpis: Record<string, number> }> {
    return this.domainClient.forwardGet(
      'ORDER_SERVICE_URL',
      '/internal/admin/orders',
      query,
      authHeader,
      {
        items: [],
        page: query.page ?? 1,
        limit: Math.min(query.limit ?? 20, 100),
        total: 0,
        kpis: { totalOrders: 0, deliveredOrders: 0, cancelledOrders: 0 },
      },
    );
  }
}
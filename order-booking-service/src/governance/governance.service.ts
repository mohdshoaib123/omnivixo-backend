import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Money,
  PaginatedResult,
  PLATFORM_SUPPORT_CONNECTION,
} from '../common/types/common.types.js';
import {
  PlatformSetting,
  PlatformSettingDocument,
} from './schemas/platform-setting.schema.js';
import {
  AnalyticsQueryDto,
  ReportsQueryDto,
  UpdatePlatformSettingsDto,
} from './dto/governance.dto.js';
import { AuditLogService } from './audit-log.service.js';

const DEFAULT_SETTINGS = {
  generalSettings: {
    marketplaceName: 'Omnivixo Multi-Vendor',
    supportEmail: 'support@omnivixo.com',
    contactPhone: '+91 12345 67890',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata (GMT+5:30)',
    orderPrefix: 'OMN-',
  },
  commissionSettings: {
    productCommission: 8.5,
    serviceCommission: 12,
    minPayoutThreshold: 200000,
    payoutCycle: 'Weekly (Every Friday)',
    autoPayout: true,
  },
  gatewaySettings: {
    razorpayEnabled: true,
    stripeEnabled: true,
    codEnabled: true,
    upiAutoVerify: true,
  },
  kycSettings: {
    autoApproveVendors: false,
    requireGstin: true,
    requirePan: true,
    requireBankProof: true,
    requireServiceLicense: true,
  },
};

@Injectable()
export class GovernanceService {
  constructor(
    @InjectModel(PlatformSetting.name, PLATFORM_SUPPORT_CONNECTION)
    private readonly settingModel: Model<PlatformSettingDocument>,
    private readonly auditLogService: AuditLogService,
  ) {}

  async getSettings() {
    const docs = await this.settingModel
      .find({
        key: {
          $in: [
            'generalSettings',
            'commissionSettings',
            'gatewaySettings',
            'kycSettings',
          ],
        },
      })
      .lean();

    const map = new Map(docs.map((d) => [d.key, d]));

    return {
      generalSettings:
        map.get('generalSettings')?.value ?? DEFAULT_SETTINGS.generalSettings,
      commissionSettings:
        map.get('commissionSettings')?.value ??
        DEFAULT_SETTINGS.commissionSettings,
      gatewaySettings:
        map.get('gatewaySettings')?.value ?? DEFAULT_SETTINGS.gatewaySettings,
      kycSettings:
        map.get('kycSettings')?.value ?? DEFAULT_SETTINGS.kycSettings,
    };
  }

  async updateSettings(
    dto: UpdatePlatformSettingsDto,
    actor: { sub: string; email: string; roles: string[]; ip?: string },
  ) {
    const touchesSensitiveSettings =
      Boolean(dto.gatewaySettings) || Boolean(dto.kycSettings);

    if (touchesSensitiveSettings && !actor.roles.includes('super-admin')) {
      throw new ForbiddenException(
        'Only super-admin can modify payment gateway or KYC settings',
      );
    }

    const keys: Array<keyof UpdatePlatformSettingsDto> = [
      'generalSettings',
      'commissionSettings',
      'gatewaySettings',
      'kycSettings',
    ];

    const updatedKeys: string[] = [];
    for (const key of keys) {
      if (dto[key]) {
        await this.settingModel.findOneAndUpdate(
          { key },
          {
            $set: {
              value: dto[key],
              updatedBy: actor.sub,
            },
          },
          { upsert: true, new: true },
        );
        updatedKeys.push(key);
      }
    }

    await this.auditLogService.record({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'Settings',
      module: 'Settings',
      targetType: 'PlatformSetting',
      targetId: updatedKeys.join(',') || 'none',
      severity: touchesSensitiveSettings ? 'Warning' : 'Info',
      details: `Updated platform settings: ${updatedKeys.join(', ')}`,
      ipAddress: actor.ip,
      metadata: { updatedKeys },
    });

    const settings = await this.getSettings();
    return {
      ...settings,
      updatedAt: new Date().toISOString(),
    };
  }

  async getAnalytics(query: AnalyticsQueryDto) {
    const gmv: Money = { amount: 0, currency: 'INR' };

    return {
      period: query.period ?? '30d',
      groupBy: query.groupBy ?? 'day',
      from: query.from ?? null,
      to: query.to ?? null,
      metrics: {
        grossMerchandiseValue: gmv,
        totalOrders: 0,
        activeCustomers: 0,
        conversionRate: 0,
      },
      series: [],
      categories: [],
      channels: [],
      vendors: [],
      demographics: [],
      devices: [],
    };
  }

  async getReports(
    query: ReportsQueryDto,
  ): Promise<
    PaginatedResult<Record<string, any>> & {
      report: string;
      period: string;
      from: string | null;
      to: string | null;
      summary: {
        totalRevenue: Money;
        totalCommission: Money;
        totalOrders: number;
      };
    }
  > {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);

    return {
      report: query.report ?? 'revenue',
      period: query.period ?? '30d',
      from: query.from ?? null,
      to: query.to ?? null,
      summary: {
        totalRevenue: { amount: 0, currency: 'INR' },
        totalCommission: { amount: 0, currency: 'INR' },
        totalOrders: 0,
      },
      items: [],
      page,
      limit,
      total: 0,
    };
  }
}
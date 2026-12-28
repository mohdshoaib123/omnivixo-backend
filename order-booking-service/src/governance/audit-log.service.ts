import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  PaginatedResult,
  PLATFORM_SUPPORT_CONNECTION,
} from '../common/types/common.types.js';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema.js';
import { AuditLogQueryDto } from './dto/governance.dto.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'refreshToken',
  'secret',
  'apiKey',
  'razorpaySecret',
  'stripeSecret',
  'bankAccount',
]);

export interface AuditLogItem {
  id: string;
  dateTime?: Date;
  user: string;
  action: string;
  module: string;
  targetType: string;
  targetId: string;
  details: string;
  ipAddress: string;
  severity: string;
  metadata: Record<string, any>;
}

@Injectable()
export class AuditLogService {
  constructor(
    @InjectModel(AuditLog.name, PLATFORM_SUPPORT_CONNECTION)
    private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async record(entry: {
    actorId: string;
    actorEmail?: string;
    action:
      | 'Login'
      | 'Logout'
      | 'Create'
      | 'Update'
      | 'Delete'
      | 'Webhook'
      | 'Login Failed'
      | 'Settings'
      | 'Withdraw';
    module: string;
    targetType: string;
    targetId: string;
    severity?: 'Info' | 'Warning' | 'Error' | 'Critical';
    details?: string;
    ipAddress?: string;
    metadata?: Record<string, any>;
  }) {
    const redactedMetadata = this.redactObject(entry.metadata ?? {});
    return this.auditLogModel.create({
      ...entry,
      severity: entry.severity ?? 'Info',
      metadata: redactedMetadata,
    });
  }

  async query(
    query: AuditLogQueryDto,
  ): Promise<PaginatedResult<AuditLogItem> & { kpis: Record<string, number> }> {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const filter: Record<string, any> = {};

    if (query.user) {
      filter.$or = [
        { actorId: { $regex: query.user, $options: 'i' } },
        { actorEmail: { $regex: query.user, $options: 'i' } },
      ];
    }
    if (query.action) filter.action = query.action;
    if (query.module) filter.module = { $regex: query.module, $options: 'i' };
    if (query.severity) filter.severity = query.severity;

    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = new Date(query.from);
      if (query.to) filter.createdAt.$lte = new Date(query.to);
    }

    const [docs, total, severityAgg] = await Promise.all([
      this.auditLogModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.auditLogModel.countDocuments(filter),
      this.auditLogModel.aggregate([
        { $match: filter },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
    ]);

    const counts: Record<string, number> = {
      Info: 0,
      Warning: 0,
      Error: 0,
      Critical: 0,
    };
    for (const row of severityAgg) {
      if (row._id in counts) counts[row._id] = row.count;
    }

    return {
      items: docs.map((d) => ({
        id: String(d._id),
        dateTime: d.createdAt,
        user: d.actorEmail || d.actorId,
        action: d.action,
        module: d.module,
        targetType: d.targetType,
        targetId: d.targetId,
        details: d.details ?? '',
        ipAddress: d.ipAddress ?? '',
        severity: d.severity,
        metadata: d.metadata,
      })),
      page,
      limit,
      total,
      kpis: {
        totalLogs: total,
        infoCount: counts.Info,
        warningCount: counts.Warning,
        errorCount: counts.Error,
        criticalCount: counts.Critical,
      },
    };
  }

  private redactObject(obj: Record<string, any>): Record<string, any> {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (SENSITIVE_KEYS.has(k)) {
        out[k] = '[REDACTED]';
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = this.redactObject(v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }
}
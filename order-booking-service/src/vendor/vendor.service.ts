import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import {
  PaginatedResult,
  PAYMENTS_VENDOR_FINANCE_CONNECTION,
} from '../common/types/common.types.js';
import { AuditLogService } from '../governance/audit-log.service.js';
import {
  VendorApplication,
  VendorApplicationDocument,
} from './schemas/vendor-application.schema.js';
import {
  VendorProfile,
  VendorProfileDocument,
} from './schemas/vendor-profile.schema.js';
import {
  AdminVendorsQueryDto,
  ApplySellerDto,
  ReviewVendorDto,
} from './dto/vendors.dto.js';

@Injectable()
export class VendorsService {
  constructor(
    @InjectModel(VendorApplication.name, PAYMENTS_VENDOR_FINANCE_CONNECTION)
    private readonly applicationModel: Model<VendorApplicationDocument>,
    @InjectModel(VendorProfile.name, PAYMENTS_VENDOR_FINANCE_CONNECTION)
    private readonly vendorModel: Model<VendorProfileDocument>,
    private readonly auditLogService: AuditLogService,
  ) {}

  async applySeller(dto: ApplySellerDto, userId?: string) {
    const existingOpen = await this.applicationModel.findOne({
      email: dto.email,
      status: { $in: ['submitted', 'under_review'] },
    });

    if (existingOpen) {
      throw new ConflictException(
        'An application for this email is already under review',
      );
    }

    const ref = `SEL${Date.now().toString().slice(-6)}${randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const created = await this.applicationModel.create({
      ref,
      userId: userId ?? null,
      businessName: dto.businessName,
      ownerName: dto.ownerName,
      email: dto.email,
      phone: dto.phone,
      sellerType: dto.sellerType,
      category: dto.category,
      city: dto.city,
      gstin: dto.gstin ?? '',
      website: dto.website ?? '',
      about: dto.about ?? '',
      consentAt: new Date(),
      status: 'submitted',
    });

    return {
      id: String(created._id),
      ref: created.ref,
      status: created.status,
    };
  }

  async getAdminVendors(
    query: AdminVendorsQueryDto,
  ): Promise<
    PaginatedResult<any> & {
      kpis: Record<string, number>;
      recentActivities: any[];
    }
  > {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const filter: Record<string, any> = {};

    if (query.q) {
      filter.$or = [
        { businessName: { $regex: query.q, $options: 'i' } },
        { ownerName: { $regex: query.q, $options: 'i' } },
        { email: { $regex: query.q, $options: 'i' } },
        { phone: { $regex: query.q, $options: 'i' } },
      ];
    }
    if (query.status) filter.status = query.status;
    if (query.type) filter.vendorType = query.type;
    if (query.location) {
      filter.city = { $regex: query.location, $options: 'i' };
    }
    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = new Date(query.from);
      if (query.to) filter.createdAt.$lte = new Date(query.to);
    }

    const [
      vendors,
      total,
      activeCount,
      pendingVendorsCount,
      pendingAppsCount,
      recentApps,
    ] = await Promise.all([
      this.vendorModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.vendorModel.countDocuments(filter),
      this.vendorModel.countDocuments({ status: 'active' }),
      this.vendorModel.countDocuments({ status: 'pending' }),
      this.applicationModel.countDocuments({
        status: { $in: ['submitted', 'under_review'] },
      }),
      this.applicationModel
        .find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('ref businessName sellerType city status createdAt')
        .lean(),
    ]);

    return {
      items: vendors.map((v) => ({
        id: String(v._id),
        userId: v.userId ?? null,
        storeName: v.businessName,
        ownerName: v.ownerName,
        email: v.email,
        phone: v.phone,
        type: v.vendorType,
        category: v.category,
        location: v.city,
        gstin: v.gstin ?? '',
        kycStatus: v.kycStatus,
        commissionBasisPoints: v.commissionBasisPoints,
        status: v.status,
        joinedOn: v.createdAt,
      })),
      page,
      limit,
      total,
      kpis: {
        totalVendors: total,
        activeVendors: activeCount,
        pendingVendors: pendingVendorsCount,
        pendingApplications: pendingAppsCount,
      },
      recentActivities: recentApps.map((a) => ({
        id: String(a._id),
        ref: a.ref,
        businessName: a.businessName,
        type: a.sellerType,
        city: a.city,
        status: a.status,
        createdAt: a.createdAt,
      })),
    };
  }

  async reviewVendor(
    id: string,
    dto: ReviewVendorDto,
    actor: { sub: string; email?: string; ip?: string },
  ) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid vendor or application ID');
    }

    if ((dto.decision === 'reject' || dto.decision === 'suspend') && !dto.reason) {
      throw new BadRequestException(
        `Reason is required when decision is ${dto.decision}`,
      );
    }

    const now = new Date();
    let response: Record<string, any>;

    const vendor = await this.vendorModel.findById(id);
    if (vendor) {
      if (dto.decision === 'approve') {
        vendor.status = 'active';
        vendor.kycStatus = 'verified';
      } else if (dto.decision === 'reject') {
        vendor.status = 'rejected';
        vendor.kycStatus = 'rejected';
      } else {
        vendor.status = 'suspended';
      }

      if (dto.commissionBasisPoints !== undefined) {
        vendor.commissionBasisPoints = dto.commissionBasisPoints;
      }
      vendor.reviewedBy = actor.sub;
      vendor.reviewedAt = now;
      vendor.reviewReason = dto.reason ?? null;
      await vendor.save();

      if (vendor.applicationId) {
        await this.applicationModel.findByIdAndUpdate(vendor.applicationId, {
          $set: {
            status: dto.decision === 'approve' ? 'approved' : 'rejected',
            reviewerId: actor.sub,
            reviewedAt: now,
            rejectionReason:
              dto.decision === 'approve' ? null : (dto.reason ?? null),
          },
        });
      }

      response = {
        id: String(vendor._id),
        status: vendor.status,
        kycStatus: vendor.kycStatus,
        reviewedAt: vendor.reviewedAt,
      };
    } else {
      const application = await this.applicationModel.findById(id);
      if (!application) {
        throw new NotFoundException('Vendor profile or application not found');
      }
      if (dto.decision === 'suspend') {
        throw new BadRequestException(
          'Cannot suspend a pending application; approve or reject it instead',
        );
      }

      application.status = dto.decision === 'approve' ? 'approved' : 'rejected';
      application.reviewerId = actor.sub;
      application.reviewedAt = now;
      application.rejectionReason =
        dto.decision === 'reject' ? (dto.reason ?? null) : null;
      await application.save();

      if (dto.decision === 'approve') {
        const defaultCommissionBps =
          application.sellerType === 'service_provider' ? 1200 : 850;

        const createdProfile = await this.vendorModel.findOneAndUpdate(
          { applicationId: String(application._id) },
          {
            $setOnInsert: {
              userId: application.userId ?? null,
              applicationId: String(application._id),
              businessName: application.businessName,
              ownerName: application.ownerName,
              email: application.email,
              phone: application.phone,
              vendorType: application.sellerType,
              category: application.category,
              city: application.city,
              gstin: application.gstin ?? '',
            },
            $set: {
              status: 'active',
              kycStatus: 'verified',
              commissionBasisPoints:
                dto.commissionBasisPoints ?? defaultCommissionBps,
              reviewedBy: actor.sub,
              reviewedAt: now,
              reviewReason: null,
            },
          },
          { upsert: true, new: true },
        );

        response = {
          id: String(createdProfile._id),
          applicationId: String(application._id),
          status: createdProfile.status,
          kycStatus: createdProfile.kycStatus,
          reviewedAt: createdProfile.reviewedAt,
        };
      } else {
        response = {
          applicationId: String(application._id),
          status: application.status,
          rejectionReason: application.rejectionReason,
          reviewedAt: application.reviewedAt,
        };
      }
    }

    await this.auditLogService.record({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'Update',
      module: 'Vendors',
      targetType: 'Vendor',
      targetId: id,
      severity: dto.decision === 'approve' ? 'Info' : 'Warning',
      details: `Vendor review decision: ${dto.decision}`,
      ipAddress: actor.ip,
      metadata: {
        decision: dto.decision,
        reason: dto.reason,
        commissionBasisPoints: dto.commissionBasisPoints,
      },
    });

    return response;
  }

  async findActiveProfileByUserId(userId: string) {
    return this.vendorModel.findOne({ userId, status: 'active' }).lean();
  }

  async getDashboardSummary() {
    const [totalVendors, activeVendors, pendingKyc, topVendors] =
      await Promise.all([
        this.vendorModel.countDocuments(),
        this.vendorModel.countDocuments({ status: 'active' }),
        this.applicationModel.countDocuments({
          status: { $in: ['submitted', 'under_review'] },
        }),
        this.vendorModel
          .find({ status: 'active' })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('businessName vendorType city category')
          .lean(),
      ]);

    return {
      kpis: { totalVendors, activeVendors, pendingKyc },
      topVendors: topVendors.map((v) => ({
        id: String(v._id),
        storeName: v.businessName,
        type: v.vendorType,
        city: v.city,
        category: v.category,
      })),
    };
  }
}
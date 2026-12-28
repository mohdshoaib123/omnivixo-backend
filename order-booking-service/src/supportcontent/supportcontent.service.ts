import { createHash, randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  PaginatedResult,
  PLATFORM_SUPPORT_CONNECTION,
} from '../common/types/common.types.js';
import {
  SupportTicket,
  SupportTicketDocument,
} from './schemas/support-ticket.schema.js';
import {
  CareerRole,
  CareerRoleDocument,
} from './schemas/career-role.schema.js';
import {
  CareerApplication,
  CareerApplicationDocument,
} from './schemas/career-application.schema.js';
import {
  ContactSubmission,
  ContactSubmissionDocument,
} from './schemas/contact-submission.schema.js';
import {
  NewsletterSubscription,
  NewsletterSubscriptionDocument,
} from './schemas/newsletter-subscription.schema.js';
import {
  CareerRolesQueryDto,
  CreateCareerApplicationDto,
  CreateContactSubmissionDto,
  CreateSellerTicketDto,
  SubscribeNewsletterDto,
} from './dto/support-content.dto.js';

export interface CareerRoleItem {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
}

@Injectable()
export class SupportContentService {
  constructor(
    @InjectModel(SupportTicket.name, PLATFORM_SUPPORT_CONNECTION)
    private readonly ticketModel: Model<SupportTicketDocument>,
    @InjectModel(CareerRole.name, PLATFORM_SUPPORT_CONNECTION)
    private readonly careerRoleModel: Model<CareerRoleDocument>,
    @InjectModel(CareerApplication.name, PLATFORM_SUPPORT_CONNECTION)
    private readonly careerApplicationModel: Model<CareerApplicationDocument>,
    @InjectModel(ContactSubmission.name, PLATFORM_SUPPORT_CONNECTION)
    private readonly contactModel: Model<ContactSubmissionDocument>,
    @InjectModel(NewsletterSubscription.name, PLATFORM_SUPPORT_CONNECTION)
    private readonly newsletterModel: Model<NewsletterSubscriptionDocument>,
  ) {}

  async createSellerTicket(dto: CreateSellerTicketDto) {
    const ref = this.generateRef('TKT');
    const created = await this.ticketModel.create({
      ref,
      name: dto.name,
      email: dto.email,
      store: dto.store ?? '',
      topic: dto.topic,
      messages: [
        { body: dto.message, authorId: 'requester', createdAt: new Date() },
      ],
      status: 'open',
    });

    return {
      id: String(created._id),
      ref: created.ref,
      status: created.status,
    };
  }

  async createCareerApplication(dto: CreateCareerApplicationDto) {
    const ref = this.generateRef('APP');
    const created = await this.careerApplicationModel.create({
      ref,
      fullName: dto.fullName,
      email: dto.email,
      phone: dto.phone,
      roleId: dto.role,
      roleTitle: dto.roleTitle ?? '',
      profileUrl: dto.profileUrl,
      message: dto.message ?? '',
      status: 'submitted',
    });

    return {
      id: String(created._id),
      ref: created.ref,
      status: created.status,
    };
  }

  async getCareerRoles(
    query: CareerRolesQueryDto,
  ): Promise<PaginatedResult<CareerRoleItem>> {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const filter: Record<string, any> = { status: 'published' };

    if (query.department) {
      filter.department = query.department;
    }
    if (query.q) {
      filter.$or = [
        { title: { $regex: query.q, $options: 'i' } },
        { department: { $regex: query.q, $options: 'i' } },
        { location: { $regex: query.q, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.careerRoleModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.careerRoleModel.countDocuments(filter),
    ]);

    return {
      items: items.map((role) => ({
        id: String(role._id),
        title: role.title,
        department: role.department,
        location: role.location,
        type: role.type,
        summary: role.summary,
        responsibilities: role.responsibilities,
        requirements: role.requirements,
      })),
      page,
      limit,
      total,
    };
  }

  async createContactSubmission(dto: CreateContactSubmissionDto) {
    const ref = this.generateRef('CNT');
    const created = await this.contactModel.create({
      ref,
      fullName: dto.fullName,
      email: dto.email,
      phone: dto.phone ?? '',
      subject: dto.subject,
      orderId: dto.orderId ?? '',
      message: dto.message,
      status: 'received',
    });

    return {
      id: String(created._id),
      ref: created.ref,
      status: created.status,
    };
  }

  async subscribeNewsletter(dto: SubscribeNewsletterDto) {
    const rawToken = randomBytes(24).toString('hex');
    const tokenHash = this.hashToken(rawToken);

    await this.newsletterModel.findOneAndUpdate(
      { email: dto.email },
      {
        $set: {
          status: 'subscribed',
          source: dto.source ?? 'website',
          consentAt: new Date(),
          unsubscribeTokenHash: tokenHash,
        },
      },
      { upsert: true, new: true },
    );

    return {
      status: 'subscribed',
      ref: this.generateRef('NWS'),
    };
  }

  async unsubscribeNewsletter(token: string) {
    const tokenHash = this.hashToken(token);
    const updated = await this.newsletterModel.findOneAndUpdate(
      { unsubscribeTokenHash: tokenHash },
      { $set: { status: 'unsubscribed' } },
      { new: true },
    );

    if (!updated) {
      throw new NotFoundException('Invalid or expired unsubscribe token');
    }

    return { status: 'unsubscribed' };
  }

  private generateRef(prefix: string): string {
    const suffix = `${Date.now().toString().slice(-6)}${randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
    return `${prefix}${suffix}`;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
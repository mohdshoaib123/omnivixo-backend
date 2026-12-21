import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { LocalService } from './schema/local-service.schema.js';
import { Model, Types } from 'mongoose';
import { Connection } from 'mongoose';
import { ReviewsService } from '../review/review.service.js';
import { CreateServiceDto, ServicesDto, UpdateServiceDto, VendorServicesDto } from './dto/local-service.dto.js';
import { isAvailableToday } from './utils/service-hours.util.js';


// "a+b" should be searched as text, not as a regex
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class LocalServicesService {
  constructor(
    @InjectModel(LocalService.name)
    private readonly Service: Model<LocalService>,

    // Used only to check the category (categories collection)
    @InjectConnection()
    private readonly connection: Connection,

    private readonly reviews: ReviewsService,
  ) {}

  /* ================================================================ */
  /* Public (customers)                                                */
  /* ================================================================ */

  /** Service directory: active services with optional search and filters. */
  async  getServices(query: ServicesDto) {
    const filter: Record<string, any> = { status: 'active' };

    if (query.q) {
      filter.name = { $regex: escapeRegex(query.q), $options: 'i' };
    }
    if (query.category) {
      filter.categoryId = query.category;
    }
    if (query.city) {
      // serviceCities is an array, so match if ANY city is equal (ignore case)
      filter.serviceCities = {
        $regex: `^${escapeRegex(query.city)}$`,
        $options: 'i',
      };
    }

    const skip = (query.page - 1) * query.limit;

    const [services, total] = await Promise.all([
      this.Service
        .find(filter)
        .select('-vendorId') // customers do not need the vendor's account id
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.Service.countDocuments(filter),
    ]);

    const items = services.map((service) => ({
      ...service,
      availableToday: isAvailableToday(service.workingHours),
    }));

    return { items, page: query.page, limit: query.limit, total };
  }

  /** One service with today's availability and the rating summary. */
  async getservice(serviceId: string) {
    const service = await this.Service
      .findOne({ _id: serviceId, status: 'active' })
      .select('-vendorId')
      .lean();

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    const rating = await this.reviews.getSummary('service', serviceId);

    return {
      ...service,
      availableToday: isAvailableToday(service.workingHours),
      rating, // { average, count, breakdown }
    };
  }

  /** Service pictures. */
  async getMedia(serviceId: string) {
    const service = await this.Service
      .findOne({ _id: serviceId, status: 'active' })
      .select('images')
      .lean();

    if (!service) {
      throw new NotFoundException('Service not found');
    }
    return { images: service.images };
  }

  /* ================================================================ */
  /* Vendor (service provider)                                         */
  /* ================================================================ */

  /** The provider's own services (any status). */
  getMyServices(vendorId: string, query: VendorServicesDto) {
     const filter: Record<string, any> = { vendorId };
    if (query.status) {
      filter.status = query.status;
    }
    return this.Service.find(filter).sort({ createdAt: -1 }).lean();
  }

  async getMyService(vendorId: string, serviceId: string) {
    const service = await this.Service.findOne({ _id: serviceId, vendorId }).lean();

    if (!service) {
      // 404 (not 403) so we do not reveal that the service exists
      throw new NotFoundException('Service not found');
    }
    return { ...service, availableToday: isAvailableToday(service.workingHours) };
  }

  async createService(vendorId: string, dto: CreateServiceDto) {
    await this.assertServiceCategory(dto.categoryId);

    try {
      // New services always start as draft
      return await this.Service.create({ ...dto, vendorId, status: 'draft' });
    } catch (error: any) {
      // 11000 = MongoDB duplicate key (slug already used)
      if (error?.code === 11000) {
        throw new ConflictException('This slug already exists');
      }
      throw error;
    }
  }

  async updateService(vendorId: string, serviceId: string, dto: UpdateServiceDto) {
    if (dto.categoryId) {
      await this.assertServiceCategory(dto.categoryId);
    }

    const service = await this.Service
      .findOneAndUpdate({ _id: serviceId, vendorId }, dto, { new: true })
      .lean();

    if (!service) {
      throw new NotFoundException('Service not found');
    }
    return service;
  }

  /** Soft delete: old bookings still need the service data. */
  archiveService(vendorId: string, serviceId: string) {
    return this.updateService(vendorId, serviceId, { status: 'archived' });
  }

  /* ================================================================ */
  /* Helpers                                                           */
  /* ================================================================ */

  /** The category must exist, be active and be of kind "service". */
  private async assertServiceCategory(categoryId: string): Promise<void> {
    const count = await this.connection.collection('categories').countDocuments(
      {
        _id: new Types.ObjectId(categoryId),
        kind: 'service',
        status: 'active',
      },
      { limit: 1 },
    );

    if (count === 0) {
      throw new BadRequestException('categoryId must be an active service category');
    }
  }
}
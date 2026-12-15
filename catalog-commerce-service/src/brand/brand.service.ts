import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {  Model } from 'mongoose';
import { Brand } from './schema/brand.schema.js';
import { BrandsDto, CreateBrandDto,  UpdateBrandDto } from './dto/brand.dto.js';


@Injectable()
export class BrandsService {
  constructor(
    @InjectModel(Brand.name)
    private readonly Brand: Model<Brand>,
  ) {}

  /** Public: active brands for the filter sidebar and deal sections. */
 getActiveBrands(query: BrandsDto) {
   const filter: any = { status: 'active' };

    if (query.q) {
      // escape special regex characters so "a+b" does not break the search
      const safe = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: safe, $options: 'i' };
    }

    return this.Brand.find(filter).sort({ name: 1 }).lean();
  }

  /** Admin: create a brand. */
  async create(dto: CreateBrandDto) {
    try {
      return await this.Brand.create(dto);
    } catch (error: any) {
      // 11000 = MongoDB duplicate key (slug already used)
      if (error?.code === 11000) {
        throw new ConflictException('This slug already exists');
      }
      throw error;
    }
  }

  /** Admin: update a brand (also used to deactivate it). */
  async update(brandId: string, dto: UpdateBrandDto) {
    try {
      const brand = await this.Brand
        .findByIdAndUpdate(brandId, dto, { new: true })
        .lean();

      if (!brand) {
        throw new NotFoundException('Brand not found');
      }
      return brand;
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('This slug already exists');
      }
      throw error;
    }
  }
}
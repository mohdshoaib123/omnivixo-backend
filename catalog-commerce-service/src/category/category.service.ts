import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {  Model } from 'mongoose';
import { Category } from './schema/category.schema.js';
import { CategoriesDto, CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';


@Injectable()
export class CategoryService {
  constructor(
    @InjectModel(Category.name)
    private readonly Category: Model<Category>,
  ) {}

  /** Public: active categories, optionally only products or only services. */
 getActiveCategories(query: CategoriesDto) {
    const filter: any = { status: 'active' };
    if (query.kind) {
      filter.kind = query.kind;
    }

    return this.Category
      .find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .lean();
  }

  /** Admin: create a category. */
  async create(dto: CreateCategoryDto) {
    try {
      return await this.Category.create(dto);
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('This slug already exists');
      }
      throw error;
    }
  }

  /** Admin: update a category (also used to deactivate it). */
  async update(categoryId: string, dto: UpdateCategoryDto) {
    const category = await this.Category
      .findByIdAndUpdate(categoryId, dto, { new: true })
      .lean();

    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }
}
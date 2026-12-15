import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CategoryService } from './category.service.js';
import { CategoriesDto, CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';

/* Public: no login needed */
@Controller('catalog/categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  // GET /catalog/categories?kind=product
  @Get()
  list(@Query() query: CategoriesDto) {
    return this.categoryService.getActiveCategories(query);
  }
}

/* Admin only. These routes are my proposal, they are not in your spec yet. */
@Controller('admin/catalog/categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminCategoriesController {
  constructor(private readonly categoryService: CategoryService) {}

  // POST /admin/catalog/categories
  @Post()
  create(@Body() dto: CreateCategoryDto) {
    return this.categoryService.create(dto);
  }

  // PATCH /admin/catalog/categories/:id
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoryService.update(id, dto);
  }

  // DELETE /admin/catalog/categories/:id   (deactivates, products keep their category)
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    await this.categoryService.update(id, { status: 'inactive' });
  }
}
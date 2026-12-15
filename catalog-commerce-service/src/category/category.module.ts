import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Category, CategorySchema } from './schema/category.schema.js';
import { CategoryService } from './category.service.js';
import { AdminCategoriesController, CategoryController } from './category.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: Category.name, schema: CategorySchema }],
      
    ),
  ],
  controllers: [CategoryController, AdminCategoriesController],
  providers: [CategoryService],
  exports: [CategoryService],
})
export class CategoryModule {}
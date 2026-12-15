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
import { BrandsDto, CreateBrandDto, UpdateBrandDto } from './dto/brand.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { BrandsService } from './brand.service.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';


/* Public: no login needed */
@Controller('catalog/brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  // GET /catalog/brands?q=
  @Get()
  list(@Query() query: BrandsDto) {
    return this.brandsService.getActiveBrands(query);
  }
}

/* Admin only. These routes are my proposal, they are not in your spec yet. */
@Controller('admin/catalog/brands')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminBrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  // POST /admin/catalog/brands
  @Post()
  create(@Body() dto: CreateBrandDto) {
    return this.brandsService.create(dto);
  }

  // PATCH /admin/catalog/brands/:id
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateBrandDto,
  ) {
    return this.brandsService.update(id, dto);
  }

  // DELETE /admin/catalog/brands/:id   (deactivates, does not remove)
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    await this.brandsService.update(id, { status: 'inactive' });
  }
}




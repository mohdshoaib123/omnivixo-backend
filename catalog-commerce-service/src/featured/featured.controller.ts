import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { FeaturedService } from './featured.service.js';
import { FeaturedDto, FeaturedType, SetFeaturedDto } from './dto/featured.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';


/* Public: no login needed */
@Controller('catalog/featured')
export class FeaturedController {
  constructor(private readonly featured: FeaturedService) {}

  // GET /catalog/featured?limit=8
  @Get()
  list(@Query() query: FeaturedDto) {
    return this.featured.listFeatured(query);
  }
}

/* Admin only. This route is my proposal, it is not in your spec yet. */
@Controller('admin/catalog/featured')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminFeaturedController {
  constructor(private readonly featured: FeaturedService) {}

  // PATCH /admin/catalog/featured/products/:id   body: { "featured": true }
  // type is one of: products | shops | services
  @Patch(':type/:id')
  set(
    @Param('type', new ParseEnumPipe(FeaturedType)) type: FeaturedType,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: SetFeaturedDto,
  ) {
    return this.featured.setFeatured(type, id, dto.featured);
  }
}
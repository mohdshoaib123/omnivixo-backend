import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { ShopsService } from './shop.service.js';
import { AdminUpdateShopDto, CreateShopDto, NearbyShopsDto, ShopsDto, UpdateShopDto, VendorListShopsDto } from './dto/shop.dto.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type{ AuthenticatedRequest } from '../common/types/auth.type.js';


/* ------------------------------------------------------------------ */
/* Public routes: no login needed                                      */
/* (the shop reviews route is in ReviewsModule)                        */
/* ------------------------------------------------------------------ */
@Controller('catalog/shops')
export class ShopsController {
  constructor(private readonly shops: ShopsService) {}

  // GET /catalog/shops?q=&category=&city=&verified=&page=&limit=
  @Get()
  getShops(@Query() query: ShopsDto) {
    return this.shops.getShops(query);
  }

  // GET /catalog/shops/nearby?latitude=&longitude=&radiusKm=&limit=
  // IMPORTANT: keep this ABOVE ':id', otherwise "nearby" is read as an id.
  @Get('nearby')
  nearby(@Query() query: NearbyShopsDto) {
    return this.shops.getNearbyShops(query);
  }

  // GET /catalog/shops/:id
  @Get(':id')
  getShop(@Param('id', ParseObjectIdPipe) id: string) {
    return this.shops.getShop(id);
  }

  // GET /catalog/shops/:id/media
  @Get(':id/media')
  getMedia(@Param('id', ParseObjectIdPipe) id: string) {
    return this.shops.getMedia(id);
  }
}

/* ------------------------------------------------------------------ */
/* Vendor routes: login + role "vendor" required                       */
/* These routes are my proposal, they are not in your spec yet.        */
/* ------------------------------------------------------------------ */
@Controller('vendor/shops')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('vendor')
export class VendorShopsController {
  constructor(private readonly shops: ShopsService) {}

  // GET /vendor/shops
  @Get()
  getVendorShops(
    @Req() request: AuthenticatedRequest,
    @Query() query: VendorListShopsDto,
  ) {
    return this.shops.getVendorShops(request.user.sub, query);
  }

  // POST /vendor/shops
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateShopDto) {
    return this.shops.createShop(request.user.sub, dto);
  }

  // GET /vendor/shops/:id
  @Get(':id')
  getOne(
   @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.shops.getVendorShop(request.user.sub, id);
  }

  // PATCH /vendor/shops/:id
  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateShopDto,
  ) {
    return this.shops.updateShop(request.user.sub, id, dto);
  }
}

/* ------------------------------------------------------------------ */
/* Admin routes                                                        */
/* ------------------------------------------------------------------ */
@Controller('admin/catalog/shops')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminShopsController {
  constructor(private readonly shops: ShopsService) {}

  // PATCH /admin/catalog/shops/:id   body: { "verificationStatus": "verified" }
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: AdminUpdateShopDto,
  ) {
    return this.shops.adminUpdate(id, dto);
  }
}
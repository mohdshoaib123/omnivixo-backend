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
  Req,
  UseGuards,
} from '@nestjs/common';
import { LocalServicesService } from './local-services.service.js';
import { CreateServiceDto, ServicesDto, UpdateServiceDto, VendorServicesDto } from './dto/local-service.dto.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../common/types/auth.type.js';


/* ------------------------------------------------------------------ */
/* Public routes: no login needed                                      */
/* The reviews route is in ReviewsModule.                              */
/* The availability (free time slots) route belongs to the Booking     */
/* service: GET /catalog/services/:id/availability                     */
/* ------------------------------------------------------------------ */
@Controller('catalog/services')
export class LocalServicesController {
  constructor(private readonly services: LocalServicesService) {}

  // GET /catalog/services?q=&category=&city=&page=&limit=
  @Get()
  list(@Query() query: ServicesDto) {
    return this.services.getServices(query);
  }

  // GET /catalog/services/:id
  @Get(':id')
  getOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.services.getservice(id);
  }

  // GET /catalog/services/:id/media
  @Get(':id/media')
  media(@Param('id', ParseObjectIdPipe) id: string) {
    return this.services.getMedia(id);
  }
}

/* ------------------------------------------------------------------ */
/* Vendor routes: login + role "vendor" required                       */
/* These routes are my proposal, they are not in your spec yet.        */
/* ------------------------------------------------------------------ */
@Controller('vendor/services')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('vendor')
export class VendorServicesController {
  constructor(private readonly services: LocalServicesService) {}

  // GET /vendor/services?status=
  @Get()
  list(
    @Req() request: AuthenticatedRequest,
    @Query() query: VendorServicesDto,
  ) {
    return this.services.getMyServices(request.user.sub, query);
  }

  // POST /vendor/services
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateServiceDto) {
    return this.services.createService(request.user.sub, dto);
  }

  // GET /vendor/services/:id
  @Get(':id')
  getOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.services.getMyService(request.user.sub, id);
  }

  // PATCH /vendor/services/:id   (also used to publish: { "status": "active" })
  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.services.updateService(request.user.sub, id, dto);
  }

  // DELETE /vendor/services/:id   (archives, does not remove)
  @Delete(':id')
  @HttpCode(204)
  async archive(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ): Promise<void> {
    await this.services.archiveService(request.user.sub, id);
  }
}
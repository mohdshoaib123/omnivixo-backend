import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../common/types/common.types.js';
import { VendorsService } from './vendors.service.js';
import {
  AdminVendorsQueryDto,
  ApplySellerDto,
  ReviewVendorDto,
} from './dto/vendors.dto.js';

@Controller()
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Post('sellers/apply')
  @HttpCode(HttpStatus.CREATED)
  applySeller(@Body() dto: ApplySellerDto, @Req() req: any) {
    const userId = req.user?.sub as string | undefined;
    return this.vendorsService.applySeller(dto, userId);
  }

  @Get('admin/vendors')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('smart-admin', 'super-admin')
  getAdminVendors(@Query() query: AdminVendorsQueryDto) {
    return this.vendorsService.getAdminVendors(query);
  }

  @Patch('admin/vendors/:id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('smart-admin', 'super-admin')
  reviewVendor(
    @Param('id') id: string,
    @Body() dto: ReviewVendorDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.vendorsService.reviewVendor(id, dto, {
      sub: req.user.sub,
      email: req.user.email,
      ip: req.ip,
    });
  }
}
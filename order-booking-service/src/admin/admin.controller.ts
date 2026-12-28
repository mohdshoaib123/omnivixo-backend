import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../common/types/common.types.js';
import { AdminService } from './admin.service.js';
import {
  AdminDashboardQueryDto,
  AdminOrdersQueryDto,
  AdminUsersQueryDto,
} from './dto/admin-query.dto.js';
import { UpdateUserStatusDto } from './dto/admin-action.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboard(
    @Query() query: AdminDashboardQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.getDashboard(query, req.headers.authorization);
  }

  @Get('users')
  getUsers(
    @Query() query: AdminUsersQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.getUsers(query, req.headers.authorization);
  }

  @Patch('users/:id/status')
  updateUserStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.updateUserStatus(id, dto, {
      sub: req.user.sub,
      email: req.user.email,
      ip: req.ip,
      authHeader: req.headers.authorization,
    });
  }

  @Get('orders')
  getOrders(
    @Query() query: AdminOrdersQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.getOrders(query, req.headers.authorization);
  }
}
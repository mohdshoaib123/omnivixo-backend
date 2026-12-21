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
import { DealsService } from './deal.service.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { AdminDealsDto,  CreateDealDto, DealsDto, UpdateDealDto } from './dto/deal.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';

 
/* ------------------------------------------------------------------ */
/* Public: no login needed                                             */
/* ------------------------------------------------------------------ */
@Controller('catalog/deals')
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}
 
  // GET /catalog/deals?kind=flash&category=&brand=&page=&limit=
  @Get()
  list(@Query() query: DealsDto) {
    return this.dealsService.getLiveDeals(query);
  }
 
  // GET /catalog/deals/:id   (only if the deal is live right now)
  @Get(':id')
  getLiveDeal(@Param('id', ParseObjectIdPipe) id: string) {
    return this.dealsService.getLiveDeal(id);
  }
}
 
/* ------------------------------------------------------------------ */
/* Admin only. These routes are my proposal, not in your spec yet.     */
/* ------------------------------------------------------------------ */
@Controller('admin/catalog/deals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminDealsController {
  constructor(private readonly dealsService: DealsService) {}
 
  // GET /admin/catalog/deals?status=&page=&limit=
  @Get()
  getAllDeals(@Query() query: AdminDealsDto) {
    return this.dealsService.getAllDeals(query);
  }
 
  // GET /admin/catalog/deals/:id
  @Get(':id')
  getDeal(@Param('id', ParseObjectIdPipe) id: string) {
    return this.dealsService.getDeal(id);
  }
 
  // POST /admin/catalog/deals
  @Post()
  createDeal(@Body() dto: CreateDealDto) {
    return this.dealsService.createDeal(dto);
  }
 
  // PATCH /admin/catalog/deals/:id
  @Patch(':id')
  updateDeal(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateDealDto,
  ) {
    return this.dealsService.updateDeal(id, dto);
  }
 
  // DELETE /admin/catalog/deals/:id   (deactivates, does not remove)
  @Delete(':id')
  @HttpCode(204)
  deactivateDeal(@Param('id', ParseObjectIdPipe) id: string) {
    return this.dealsService.deactivateDeal(id);
  }
}
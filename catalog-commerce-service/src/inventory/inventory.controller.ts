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
import { InventoryService } from './inventory.service.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { InventoryDto, SetStockDto } from './dto/inventory.dto.js';
import type{ AuthenticatedRequest } from '../common/types/auth.type.js';


/* ------------------------------------------------------------------ */
/* Public: no login needed                                             */
/* ------------------------------------------------------------------ */
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  // GET /inventory/:variantId
  @Get(':variantId')
  getOne(@Param('variantId', ParseObjectIdPipe) variantId: string) {
    return this.inventory.getPublic(variantId);
  }
}

/* ------------------------------------------------------------------ */
/* Vendor routes: login + role "vendor" required                       */
/* ------------------------------------------------------------------ */
@Controller('vendor/inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('vendor')
export class VendorInventoryController {
  constructor(private readonly inventory: InventoryService) {}

  // GET /vendor/inventory?maxQuantity=5&page=&limit=   (my proposal, not in your spec)
  @Get()
  list(@Req() request: AuthenticatedRequest,
    @Query() query: InventoryDto,
  ) {
    return this.inventory.listOwn(request.user.sub, query);
  }

  // PATCH /vendor/inventory/:variantId   body: { "availableQuantity": 25 }
  @Patch(':variantId')
  setStock(
    @Req() request: AuthenticatedRequest,
    @Param('variantId', ParseObjectIdPipe) variantId: string,
    @Body() dto: SetStockDto,
  ) {
    return this.inventory.setStock(request.user.sub, variantId, dto);
  }
}
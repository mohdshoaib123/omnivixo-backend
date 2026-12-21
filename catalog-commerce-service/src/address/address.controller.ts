import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { AddressesService } from './address.service.js';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import type{ AuthenticatedRequest } from '../common/types/auth.type.js';

/* Customer only. The URL starts with /account (Identity's prefix), but the
   data is stored in the Catalog & Commerce database, as your spec says. */
@Controller('account/addresses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  // GET /account/addresses
  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.addresses.list(request.user.sub);
  }

  // POST /account/addresses
  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateAddressDto) {
    return this.addresses.create(request.user.sub, dto);
  }

  // PATCH /account/addresses/:id
  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addresses.update(request.user.sub, id, dto);
  }

  // DELETE /account/addresses/:id
  @Delete(':id')
  @HttpCode(204)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.addresses.remove(request.user.sub, id);
  }
}
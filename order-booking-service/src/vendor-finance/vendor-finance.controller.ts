import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../common/types/common.types.js';
import { VendorFinanceService } from './vendor-finance.service.js';
import {
  AdminTransactionsQueryDto,
  RequestPayoutDto,
  VendorEarningsQueryDto,
} from './dto/vendor-finance.dto.js';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class VendorFinanceController {
  constructor(private readonly financeService: VendorFinanceService) {}

  @Get('vendor/earnings')
  @Roles('vendor')
  getVendorEarnings(
    @Query() query: VendorEarningsQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.financeService.getVendorEarnings(req.user.sub, query);
  }

  @Post('vendor/payouts')
  @Roles('vendor')
  @HttpCode(HttpStatus.CREATED)
  requestPayout(
    @Body() dto: RequestPayoutDto,
    @Req() req: AuthenticatedRequest,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.financeService.requestPayout(
      req.user.sub,
      dto,
      idempotencyKey,
    );
  }

  @Get('admin/transactions')
  @Roles('smart-admin', 'super-admin')
  getAdminTransactions(@Query() query: AdminTransactionsQueryDto) {
    return this.financeService.getAdminTransactions(query);
  }
}
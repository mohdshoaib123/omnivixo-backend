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
import { JwtAuthGuard, Roles, RolesGuard } from '@app/common';
import { ParseObjectIdPipe } from '../../parse-object-id.pipe';
import { AdminPageQueryDto } from '../admin-page-query.dto';
import { CreateTaxRuleDto, UpdateTaxRuleDto } from './tax-rule.dto';
import { TaxRulesService } from './tax-rules.service';

/* Admin only. These routes are my proposal, they are not in your spec yet. */
@Controller('admin/catalog/tax-rules')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('smart-admin', 'super-admin')
export class AdminTaxRulesController {
  constructor(private readonly taxRules: TaxRulesService) {}

  // GET /admin/catalog/tax-rules?status=&page=&limit=
  @Get()
  list(@Query() query: AdminPageQueryDto) {
    return this.taxRules.list(query);
  }

  // POST /admin/catalog/tax-rules
  @Post()
  create(@Body() dto: CreateTaxRuleDto) {
    return this.taxRules.create(dto);
  }

  // PATCH /admin/catalog/tax-rules/:id
  @Patch(':id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateTaxRuleDto) {
    return this.taxRules.update(id, dto);
  }

  // DELETE /admin/catalog/tax-rules/:id   (switches off, does not remove)
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.taxRules.deactivate(id);
  }
}
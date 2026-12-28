import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { SupportContentService } from './support-content.service.js';
import {
  CareerRolesQueryDto,
  CreateCareerApplicationDto,
  CreateContactSubmissionDto,
  CreateSellerTicketDto,
  SubscribeNewsletterDto,
} from './dto/support-content.dto.js';

@Controller()
export class SupportContentController {
  constructor(private readonly supportContentService: SupportContentService) {}

  // Active frontend call: POST /seller-support/tickets
  @Post('seller-support/tickets')
  @HttpCode(HttpStatus.CREATED)
  createSellerTicket(@Body() dto: CreateSellerTicketDto) {
    return this.supportContentService.createSellerTicket(dto);
  }

  // Active frontend call: POST /careers/applications
  @Post('careers/applications')
  @HttpCode(HttpStatus.CREATED)
  createCareerApplication(@Body() dto: CreateCareerApplicationDto) {
    return this.supportContentService.createCareerApplication(dto);
  }

  // Conditionally required: GET /careers/roles
  @Get('careers/roles')
  getCareerRoles(@Query() query: CareerRolesQueryDto) {
    return this.supportContentService.getCareerRoles(query);
  }

  // Required: POST /support/contact
  @Post('support/contact')
  @HttpCode(HttpStatus.CREATED)
  createContactSubmission(@Body() dto: CreateContactSubmissionDto) {
    return this.supportContentService.createContactSubmission(dto);
  }

  // Required: POST /newsletter/subscriptions
  @Post('newsletter/subscriptions')
  @HttpCode(HttpStatus.CREATED)
  subscribeNewsletter(@Body() dto: SubscribeNewsletterDto) {
    return this.supportContentService.subscribeNewsletter(dto);
  }

  // Required: DELETE /newsletter/subscriptions/:token
  @Delete('newsletter/subscriptions/:token')
  unsubscribeNewsletter(@Param('token') token: string) {
    return this.supportContentService.unsubscribeNewsletter(token);
  }
}
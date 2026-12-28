import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PLATFORM_SUPPORT_CONNECTION } from '../common/types/common.types.js';
import { SupportContentController } from './support-content.controller.js';
import { SupportContentService } from './support-content.service.js';
import {
  SupportTicket,
  SupportTicketSchema,
} from './schemas/support-ticket.schema.js';
import { CareerRole, CareerRoleSchema } from './schemas/career-role.schema.js';
import {
  CareerApplication,
  CareerApplicationSchema,
} from './schemas/career-application.schema.js';
import {
  ContactSubmission,
  ContactSubmissionSchema,
} from './schemas/contact-submission.schema.js';
import {
  NewsletterSubscription,
  NewsletterSubscriptionSchema,
} from './schemas/newsletter-subscription.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: SupportTicket.name, schema: SupportTicketSchema },
        { name: CareerRole.name, schema: CareerRoleSchema },
        { name: CareerApplication.name, schema: CareerApplicationSchema },
        { name: ContactSubmission.name, schema: ContactSubmissionSchema },
        {
          name: NewsletterSubscription.name,
          schema: NewsletterSubscriptionSchema,
        },
      ],
      PLATFORM_SUPPORT_CONNECTION,
    ),
  ],
  controllers: [SupportContentController],
  providers: [SupportContentService],
  exports: [SupportContentService],
})
export class SupportContentModule {}
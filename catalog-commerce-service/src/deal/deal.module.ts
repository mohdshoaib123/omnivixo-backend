import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Deal, DealSchema } from './schema/deal.schema.js';
import { AdminDealsController, DealsController } from './deal.controller.js';
import { DealsService } from './deal.service.js';


@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: Deal.name, schema: DealSchema }],
      
    ),
  ],
  controllers: [DealsController, AdminDealsController],
  providers: [DealsService],
  exports: [DealsService],
})
export class DealsModule {}
import { Module } from '@nestjs/common';
import { AdminFeaturedController, FeaturedController } from './featured.controller.js';
import { FeaturedService } from './featured.service.js';


@Module({
  imports: [],
  controllers: [FeaturedController, AdminFeaturedController],
  providers: [FeaturedService],
  exports: [FeaturedService],
})
export class FeaturedModule {}
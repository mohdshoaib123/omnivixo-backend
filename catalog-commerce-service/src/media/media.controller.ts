import { Controller, Get, Param } from '@nestjs/common';
import { MediaService } from './media.service.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';


/* Public: no login needed */
@Controller('catalog')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  // GET /catalog/products/:id/media
  @Get('products/:id/media')
  product(@Param('id', ParseObjectIdPipe) id: string) {
    return this.mediaService.getProductMedia(id);
  }

  // GET /catalog/shops/:id/media
  @Get('shops/:id/media')
  shop(@Param('id', ParseObjectIdPipe) id: string) {
    return this.mediaService.getShopMedia(id);
  }

  // GET /catalog/services/:id/media
  @Get('services/:id/media')
  service(@Param('id', ParseObjectIdPipe) id: string) {
    return this.mediaService.getServiceMedia(id);
  }
}
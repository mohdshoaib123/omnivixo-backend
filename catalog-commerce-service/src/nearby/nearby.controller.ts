import { Controller, Get, Query } from '@nestjs/common';
import { NearbyShopsDto } from './dto/nearby.dto.js';
import { NearbyService } from './nearby.service.js';



/* Public: no login needed */
@Controller('catalog/shops/nearby')
export class NearbyListingsController {
  constructor(private readonly nearbyService: NearbyService) {}

  // GET /catalog/shops/nearby?latitude=&longitude=&radiusKm=&limit=
  //
  // IMPORTANT: NearbyListingsModule must be imported BEFORE ShopsModule in
  // CatalogModule. ShopsController has GET /catalog/shops/:id, and if it is
  // registered first it would treat the word "nearby" as an id.
  @Get()
  list(@Query() query: NearbyShopsDto) {
    return this.nearbyService.nearbyShops(query);
  }
}
import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service.js';
import { SearchDto } from './dto/search.dto.js';


/* Public: no login needed */
@Controller('catalog/search')
export class SearchController {
  constructor(private readonly search: SearchService) {}

  // GET /catalog/search?q=headphones&type=products&page=1&limit=10
  @Get()
  find(@Query() query: SearchDto) {
    return this.search.search(query);
  }
}
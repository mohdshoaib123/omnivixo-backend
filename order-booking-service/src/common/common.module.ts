import { Global, Module } from '@nestjs/common';
import { CatalogClientService } from './services/catalog-client.service';

@Global()
@Module({
  providers: [CatalogClientService],
  exports: [CatalogClientService],
})
export class CommonModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Inventory, InventorySchema } from './schema/inventory.schema.js';
import { InventoryController, VendorInventoryController } from './inventory.controller.js';
import { InventoryService } from './inventory.service.js';
import { ProductsModule } from '../product/product.module.js';


@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Inventory.name, schema: InventorySchema },
        
      ],
       
    
    ),
     ProductsModule,
     
  ],
  controllers: [InventoryController, VendorInventoryController],
  providers: [InventoryService],
  exports: [InventoryService], // Cart (and later Checkout / StockReservation) use it
})
export class InventoryModule {}
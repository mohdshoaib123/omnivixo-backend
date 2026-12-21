import { Module } from '@nestjs/common';
import { Address, AddressSchema } from './schema/address.schema.js';
import { AddressesService } from './address.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { AddressesController } from './address.controller.js';

@Module({
   imports:[MongooseModule.forFeature([
    { name: Address.name, schema: AddressSchema },
  ]),
],
  providers: [AddressesService],
  controllers: [AddressesController]
})

export class AddressModule {}

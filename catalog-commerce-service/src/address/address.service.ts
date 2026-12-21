import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateAddressDto, MAX_ADDRESSES, UpdateAddressDto } from './dto/address.dto.js';
import { Address } from './schema/address.schema.js';

@Injectable()
export class AddressesService {
  constructor(
    @InjectModel(Address.name)
    private readonly addresses: Model<Address>,
  ) {}

  // default pehle, phir newest
  list(customerId: string) {
    return this.addresses.find({ customerId }).sort({ isDefault: -1, createdAt: -1 }).lean();
  }

  async create(customerId: string, dto: CreateAddressDto) {
    const count = await this.addresses.countDocuments({ customerId });
    if (count >= MAX_ADDRESSES) {
      throw new BadRequestException(`You can save at most ${MAX_ADDRESSES} addresses`);
    }

    const { latitude, longitude, ...details } = dto;
    const location = this.toLocation(latitude, longitude);
    const isDefault = dto.isDefault === true || count === 0; // pehla address default
    if (isDefault) await this.unsetDefault(customerId);

    return this.addresses.create({ ...details, ...location, customerId:new Types.ObjectId(customerId), isDefault });
  }

  async update(customerId: string, addressId: string, dto: UpdateAddressDto) {
    const filter = { _id: addressId, customerId };
    const current = await this.addresses.findOne(filter).lean();
    if (!current) throw new NotFoundException('Address not found');

    if (dto.isDefault === false && current.isDefault) {
      throw new BadRequestException('Choose another address as default instead');
    }

    const { latitude, longitude, ...details } = dto;
    const location = this.toLocation(latitude, longitude);
    if (dto.isDefault && !current.isDefault) await this.unsetDefault(customerId);

    return this.addresses
      .findOneAndUpdate(filter, { ...details, ...location }, { returnDocument: 'after' })
      .lean();
  }

  async remove(customerId: string, addressId: string): Promise<void> {
    const removed = await this.addresses.findOneAndDelete({ _id: addressId, customerId }).lean();
    if (!removed) throw new NotFoundException('Address not found');

    // default delete hua to newest ko default banao
    if (removed.isDefault) {
      await this.addresses.findOneAndUpdate(
        { customerId },
        { isDefault: true },
        { sort: { createdAt: -1 } },
      );
    }
  }

  private unsetDefault(customerId: string) {
    return this.addresses.updateMany({ customerId, isDefault: true }, { isDefault: false });
  }

  // dono do ya dono mat do; MongoDB ka order [longitude, latitude] hai
  private toLocation(latitude?: number, longitude?: number) {
    if (latitude === undefined && longitude === undefined) return {};
    if (latitude === undefined || longitude === undefined) {
      throw new BadRequestException('Send both latitude and longitude');
    }
    return {
      location: {
        type: 'Point' as const,
        coordinates: [Number(longitude), Number(latitude)] as [number, number],
      },
    };
  }
}
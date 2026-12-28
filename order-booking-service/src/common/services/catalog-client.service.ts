import {
  BadGatewayException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Money } from '../interfaces/money.interface';

export interface CatalogServiceSnapshot {
  id: string;
  name: string;
  providerId: string;
  vendorId?: string;
  categoryName?: string;
  durationMinutes: number;
  startingPrice: Money;
  status: string;
}

export interface CustomerAddressSnapshot {
  id?: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postalCode: string;
  country?: string;
}

/**
 * Cross-service HTTP adapter for Catalog & Commerce (never reads catalog_commerce DB directly).
 */
@Injectable()
export class CatalogClientService {
  private readonly baseUrl: string;
  private readonly internalToken: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = (this.configService.get<string>('CATALOG_SERVICE_URL') ?? '').replace(/\/$/, '');
    this.internalToken = this.configService.get<string>('INTERNAL_SERVICE_TOKEN') ?? '';
  }

  async getServiceById(serviceId: string): Promise<CatalogServiceSnapshot> {
    if (!this.baseUrl) {
      throw new BadGatewayException('CATALOG_SERVICE_URL is not configured');
    }

    const res = await fetch(`${this.baseUrl}/catalog/services/${encodeURIComponent(serviceId)}`, {
      headers: {
        'x-internal-token': this.internalToken,
      },
    });

    if (res.status === 404) {
      throw new NotFoundException(`Service ${serviceId} not found`);
    }
    if (!res.ok) {
      throw new BadGatewayException(`Catalog service lookup failed (${res.status})`);
    }

    const data = await res.json();
    const unitAmount = Number(data.startingPrice?.amount ?? data.startingPrice ?? 0);
    return {
      id: String(data.id ?? data._id ?? serviceId),
      name: String(data.name),
      providerId: String(data.providerId ?? data.vendorId),
      vendorId: data.vendorId ? String(data.vendorId) : undefined,
      categoryName: data.categoryName ?? data.category,
      durationMinutes: Number(data.durationMinutes ?? 60),
      startingPrice: {
        amount: unitAmount,
        currency: String(data.startingPrice?.currency ?? 'INR'),
      },
      status: String(data.status ?? 'active'),
    };
  }

  async getCustomerAddressById(
    addressId: string,
    customerId: string,
  ): Promise<CustomerAddressSnapshot> {
    if (!this.baseUrl) {
      throw new BadGatewayException('CATALOG_SERVICE_URL is not configured');
    }

    const res = await fetch(`${this.baseUrl}/account/addresses`, {
      headers: {
        'x-internal-token': this.internalToken,
        'x-user-id': customerId,
        'x-user-roles': 'customer',
      },
    });

    if (!res.ok) {
      throw new BadGatewayException(`Address lookup failed (${res.status})`);
    }

    const list = (await res.json()) as Array<Record<string, unknown>>;
    const found = (Array.isArray(list) ? list : []).find(
      (item) => String(item.id ?? item._id) === addressId,
    );

    if (!found) {
      throw new NotFoundException(`Address ${addressId} not found for customer`);
    }

    return {
      id: addressId,
      fullName: String(found.recipient ?? found.fullName ?? ''),
      phone: String(found.phone ?? ''),
      line1: String(found.line1 ?? ''),
      line2: found.line2 ? String(found.line2) : undefined,
      city: String(found.city ?? ''),
      region: found.region ? String(found.region) : undefined,
      postalCode: String(found.postalCode ?? found.pincode ?? ''),
      country: found.country ? String(found.country) : 'IN',
    };
  }
}

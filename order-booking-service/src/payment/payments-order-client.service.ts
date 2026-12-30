import { BadGatewayException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Money } from '../common/types/common.types.js';

export interface OrderPaymentView {
  id: string;
  customerId: string;
  status: string;
  paymentStatus: string;
  total: Money;
  vendorSplits?: Array<{
    vendorId: string;
    vendorName: string;
    commissionBaseMinor: number;
    vendorFundedDiscountMinor?: number;
    commissionBasisPoints: number;
  }>;
}

@Injectable()
export class PaymentsOrderClientService {
  private readonly logger = new Logger(PaymentsOrderClientService.name);

  constructor(private readonly config: ConfigService) {}

  // Order ki details lao
  async getOrderForPayment(orderId: string, authHeader?: string): Promise<OrderPaymentView> {
   const res = await this.request(orderId, '', 'GET', undefined, authHeader);
    if (!res) throw new BadGatewayException('ORDER_SERVICE_URL is not configured');
    if (res.status === 404) throw new NotFoundException('Order not found');

    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      throw new BadGatewayException(data?.message || 'Failed to fetch order');
    }
    return data;
  }

  // Order service ko payment status batao
  async notifyOrderPaymentUpdated(
    orderId: string,
    payload: {
      paymentId: string;
      paymentMethod: string;
      paymentStatus: string;
      confirmOrder?: boolean;
    },
  ): Promise<void> {
   const res = await this.request(orderId, '/payment-status', 'PATCH', JSON.stringify(payload));
    if (res && !res.ok) {
      this.logger.warn(`Order ${orderId} update failed: ${res.status}`);
    }
  }

  // Common fetch. URL set nahi hai to null
private async request(
  orderId: string,
  path: string,
  method: string,
  body?: string,
  authHeader?: string,
) {
  let baseUrl = this.config.get<string>('ORDER_SERVICE_URL');
  if (!baseUrl) return null;
  baseUrl = baseUrl.replace(/\/+$/, ''); // aakhri "/" hatao

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authHeader) {
    headers['Authorization'] = authHeader;
  }

  const secret = this.config.get<string>('INTERNAL_SERVICE_SECRET');
  if (secret) {
    headers['x-internal-service-secret'] = secret;
  }

  const url = `${baseUrl}/internal/orders/${encodeURIComponent(orderId)}${path}`;
  return fetch(url, { method, headers, body });
}
}
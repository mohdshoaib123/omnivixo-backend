import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

/* What the Catalog & Commerce service sends us for one checkout quote.
   All amounts are in minor units (paise). */
export interface QuoteItem {
  productId: string;
  variantId: string;
  vendorId: string;
  name: string;
  sku: string;
  imageUrl?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface CheckoutQuote {
  id: string;
  customerId: string;
  status: 'open' | 'consumed' | 'cancelled' | 'expired';
  expiresAt: string; // ISO date
  currency: string;
  items: QuoteItem[];
  addressSnapshot: {
    recipient: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    region: string;
    postalCode: string;
    country?: string;
  };
  priceBreakdown: {
    subtotal: number;
    discount: number;
    tax: number;
    delivery: number;
    total: number;
  };
}

/**
 * Talks to the Catalog & Commerce service (CheckoutModule lives there).
 *
 * Services must not read each other's databases, so we ask over HTTP.
 * The Catalog service has to provide these two INTERNAL routes (not public,
 * not behind the API gateway, protected by INTERNAL_SERVICE_TOKEN):
 *
 *   GET  /internal/checkout-sessions/:id?customerId=...   -> CheckoutQuote
 *   POST /internal/checkout-sessions/:id/consume          body: { orderId }
 *
 * Settings (environment variables):
 *   CATALOG_SERVICE_URL     e.g. http://catalog-commerce-service:3002
 *   INTERNAL_SERVICE_TOKEN  a long secret shared by the services
 */
@Injectable()
export class CheckoutClient {
  private readonly logger = new Logger('CheckoutClient');

  private get baseUrl(): string {
    return process.env.CATALOG_SERVICE_URL ?? 'http://localhost:3002';
  }

  private get headers(): Record<string, string> {
    return {
      'content-type': 'application/json',
      'x-internal-token': process.env.INTERNAL_SERVICE_TOKEN ?? '',
    };
  }

  /** Read the quote. Throws 404 if it does not exist or is not this customer's. */
  async getQuote(checkoutSessionId: string, customerId: string): Promise<CheckoutQuote> {
    const url = `${this.baseUrl}/internal/checkout-sessions/${checkoutSessionId}?customerId=${customerId}`;
    const response = await this.call(url, { method: 'GET' });

    if (response.status === 404) {
      throw new NotFoundException('Checkout session not found');
    }
    if (!response.ok) {
      this.logger.error(`getQuote failed with status ${response.status}`);
      throw new ServiceUnavailableException('Checkout service is not available, try again');
    }
    return (await response.json()) as CheckoutQuote;
  }

  /** Tell Catalog that this quote became an order (it can not be used again). */
  async markConsumed(checkoutSessionId: string, orderId: string): Promise<void> {
    const url = `${this.baseUrl}/internal/checkout-sessions/${checkoutSessionId}/consume`;

    try {
      const response = await this.call(url, {
        method: 'POST',
        body: JSON.stringify({ orderId }),
      });
      if (!response.ok) {
        this.logger.warn(`consume failed with status ${response.status}`);
      }
    } catch (error) {
      // The order is already saved. We do NOT fail the customer because of this.
      // (The unique index on checkoutSessionId already stops a second order.)
      this.logger.warn(`consume call failed: ${(error as Error).message}`);
    }
  }

  private async call(url: string, init: { method: string; body?: string }): Promise<Response> {
    try {
      return await fetch(url, {
        ...init,
        headers: this.headers,
        signal: AbortSignal.timeout(5000), // do not wait more than 5 seconds
      });
    } catch (error) {
      this.logger.error(`request to ${url} failed: ${(error as Error).message}`);
      throw new ServiceUnavailableException('Checkout service is not available, try again');
    }
  }
}
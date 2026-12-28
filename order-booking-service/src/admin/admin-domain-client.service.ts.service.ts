import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AdminDomainClientService {
  private readonly logger = new Logger(AdminDomainClientService.name);

  constructor(private readonly config: ConfigService) {}

  async forwardGet<T>(
    serviceEnvKey: string,
    path: string,
    query: Record<string, any>,
    authHeader: string | undefined,
    fallback: T,
  ): Promise<T> {
    const baseUrl = this.config.get<string>(serviceEnvKey)?.replace(/\/+$/, '');
    if (!baseUrl) {
      this.logger.warn(
        `${serviceEnvKey} is not configured; returning empty fallback for ${path}`,
      );
      return fallback;
    }

    const params = new URLSearchParams();
    for (const [key, val] of Object.entries(query)) {
      if (val !== undefined && val !== null && val !== '') {
        params.append(key, String(val));
      }
    }

    const url = `${baseUrl}${path}${params.toString() ? `?${params.toString()}` : ''}`;
    return this.request<T>(url, { method: 'GET' }, authHeader);
  }

  async forwardMutation<T>(
    serviceEnvKey: string,
    method: 'POST' | 'PATCH' | 'PUT',
    path: string,
    body: Record<string, any>,
    authHeader: string | undefined,
  ): Promise<T> {
    const baseUrl = this.config.get<string>(serviceEnvKey)?.replace(/\/+$/, '');
    if (!baseUrl) {
      throw new BadGatewayException(
        `${serviceEnvKey} is not configured for cross-domain mutation ${path}`,
      );
    }

    return this.request<T>(
      `${baseUrl}${path}`,
      {
        method,
        body: JSON.stringify(body),
      },
      authHeader,
    );
  }

  private async request<T>(
    url: string,
    init: RequestInit,
    authHeader?: string,
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authHeader) {
      headers.Authorization = authHeader;
    }
    const internalSecret = this.config.get<string>('INTERNAL_SERVICE_SECRET');
    if (internalSecret) {
      headers['x-internal-service-secret'] = internalSecret;
    }

    const res = await fetch(url, { ...init, headers });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      throw new BadGatewayException(
        data?.message || `Upstream service error (${res.status})`,
      );
    }
    return data as T;
  }
}
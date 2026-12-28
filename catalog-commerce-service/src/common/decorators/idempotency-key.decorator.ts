import { BadRequestException, createParamDecorator, ExecutionContext } from '@nestjs/common';

// 8 to 100 letters, numbers, "-" or "_"  (a UUID fits)
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9_-]{8,100}$/;

/**
 * Use in a controller:   create(@IdempotencyKey() key: string)
 * It reads the "Idempotency-Key" header and rejects the request (400) if it
 * is missing or has a bad format.
 *
 * The frontend makes ONE random key for every "Go to checkout" click and
 * sends the SAME key again when it retries (slow network, double click).
 */
export const IdempotencyKey = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | undefined> }>();

    const key = request.headers['idempotency-key'];
    if (!key || !IDEMPOTENCY_KEY_PATTERN.test(key)) {
      throw new BadRequestException(
        'Idempotency-Key header is required (8 to 100 letters, numbers, - or _)',
      );
    }
    return key;
  },
);
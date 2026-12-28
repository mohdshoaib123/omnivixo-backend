import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';

/**
 * Lets only OTHER OUR SERVICES in (for example the Order service).
 * They send the header   x-internal-token: <INTERNAL_SERVICE_TOKEN>
 *
 * If INTERNAL_SERVICE_TOKEN is not set, NOBODY gets in. A forgotten setting
 * must never open the door.
 */
@Injectable()
export class InternalTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, unknown> }>();

    const expected = process.env.INTERNAL_SERVICE_TOKEN;
    const given = request.headers['x-internal-token'];

    if (!expected || typeof given !== 'string') {
      throw new UnauthorizedException();
    }

    const a = Buffer.from(given);
    const b = Buffer.from(expected);

    // timingSafeEqual: compares in the same time for every input (no guessing by timing)
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
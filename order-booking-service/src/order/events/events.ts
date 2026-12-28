import { Injectable, Logger } from '@nestjs/common';

export type OrderEventName =
  | 'order.created'
  | 'order.cancelled'
  | 'return.requested'
  | 'refund.requested';

/**
 * Sends events to the other services (Payment, Catalog, Notifications ...).
 *
 * RIGHT NOW it only writes the event to the log, because the message
 * broker (RabbitMQ / Kafka) is not set up yet. When it is ready, replace
 * the body of publish() with the real send. No other file has to change.
 *
 * Production tip: save the event in an "outbox" collection in the SAME
 * database write as the order, and send it from there. Then an order can
 * never be saved without its event (or the other way round).
 */
@Injectable()
export class OrderEvents {
  private readonly logger = new Logger('OrderEvents');

  publish(name: OrderEventName, payload: Record<string, unknown>): void {
    // TODO: send to the broker instead of only logging
    this.logger.log(`${name} ${JSON.stringify(payload)}`);
  }
}
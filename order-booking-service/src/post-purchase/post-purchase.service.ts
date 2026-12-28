import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { canCancelOrder, CANCELLABLE_STATUSES, canReturnOrder, RETURN_WINDOW_DAYS } from '../common/rules/order.rules.js';
import { CancelOrderDto, CreateReturnDto } from './dto/post-purchase.dto.js';
import { Order } from '../order/schema/order.schema.js';
import { OrderEvents } from '../order/events/events.js';
import { INACTIVE_RETURN_STATUSES, ReturnItem, ReturnRequest } from './schema/return.schema.js';


@Injectable()
export class PostPurchaseService {
  constructor(
    @InjectModel(Order.name)
    private readonly orders: Model<Order>,

  @InjectModel(ReturnRequest.name)
    private readonly returns: Model<ReturnRequest>,

    private readonly events: OrderEvents,
  ) {}

  /* ================================================================ */
  /* 6. Cancel an order                                                */
  /* ================================================================ */

  /**
   * Cancel until the order is packed. From "shipped" it is too late.
   *
   * The status check and the change happen in ONE database command, so
   * two clicks (or "cancel" and "ship" at the same moment) can not both win.
   */
  async cancel(customerId: string, orderId: string, dto: CancelOrderDto) {
    const now = new Date();

    const set: Record<string, unknown> = {
      status: 'cancelled',
      cancelledAt: now,
    };
    if (dto.reason) {
      set.cancellationReason = dto.reason;
    }

    const order = await this.orders
      .findOneAndUpdate(
        // only if it belongs to this customer AND is still cancellable
        { _id: orderId, customerId, status: { $in: CANCELLABLE_STATUSES } },
        {
          $set: set,
          $push: {
            statusHistory: {
              status: 'cancelled',
              at: now,
              actorId: customerId,
              ...(dto.reason && { note: dto.reason }),
            },
          },
        },
        { new: true },
      )
      .lean();

    if (!order) {
      throw await this.whyNotCancellable(customerId, orderId);
    }

    // Money already taken? Then the Payment service must give it back.
    // ("authorized" = held but not taken: the Payment service releases the hold.)
    const needsRefund = ['authorized', 'captured'].includes(order.paymentStatus);

    this.events.publish('order.cancelled', {
      orderId,
      orderNumber: order.orderNumber,
      customerId,
      items: order.items.map((item) => ({
        variantId: String(item.variantId),
        quantity: item.quantity,
      })),
    });

    if (needsRefund) {
      this.events.publish('refund.requested', {
        orderId,
        orderNumber: order.orderNumber,
        paymentId: order.paymentId ? String(order.paymentId) : null,
        customerId,
        amount: order.priceBreakdown.total,
        currency: order.currency,
        reason: 'order_cancelled',
        idempotencyKey: `refund-cancel-${orderId}`, // same key = never refunded twice
      });
    }

    return {
      id: order._id,
      orderNumber: order.orderNumber,
      status: order.status,
      cancelledAt: order.cancelledAt,
      refundRequested: needsRefund,
    };
  }

  /* ================================================================ */
  /* 7. Ask for a return / exchange / replacement                      */
  /* ================================================================ */

  async createReturn(customerId: string, orderId: string, dto: CreateReturnDto) {
    const order = await this.orders.findOne({ _id: orderId, customerId }).lean();
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Rule 1: only a delivered order, and only inside the return window
    if (order.status !== 'delivered') {
      throw new ConflictException('Only delivered orders can be returned');
    }
    if (!canReturnOrder(order)) {
      throw new ConflictException(`The ${RETURN_WINDOW_DAYS} day return window is over`);
    }

    // Rule 2: the same item can not be listed twice in one request
    const variantIds = dto.items.map((item) => item.variantId);
    if (new Set(variantIds).size !== variantIds.length) {
      throw new BadRequestException('Each item can be listed only once');
    }

    // Rule 3: how many units of each line are ALREADY in another request?
    const alreadyRequested = await this.requestedQuantities(orderId);

    // Rule 4: every item must be in the order, and not more units than are left
    const items: ReturnItem[] = dto.items.map((wanted) => {
      const line = order.items.find((item) => String(item.variantId) === wanted.variantId);
      if (!line) {
        throw new BadRequestException(`Item ${wanted.variantId} is not part of this order`);
      }

      const unitsLeft = line.quantity - (alreadyRequested.get(wanted.variantId) ?? 0);
      if (unitsLeft <= 0) {
        throw new ConflictException(`"${line.name}" already has a request`);
      }
      if (wanted.quantity > unitsLeft) {
        throw new ConflictException(`You can request at most ${unitsLeft} of "${line.name}"`);
      }

      // copy the line, so the request stays correct even if the product changes
      return {
        variantId: line.variantId,
        productId: line.productId,
        name: line.name,
        sku: line.sku,
        imageUrl: line.imageUrl,
        unitPrice: line.unitPrice,
        quantity: wanted.quantity,
      };
    });

    const now = new Date();
    const request = await this.returns.create({
      orderId,
      customerId,
      type: dto.type,
      items,
      reason: dto.reason,
      note: dto.note,
      status: 'requested',
      statusHistory: [{ status: 'requested', at: now, actorId: customerId }],
    });

    this.events.publish('return.requested', {
      returnRequestId: String(request._id),
      orderId,
      orderNumber: order.orderNumber,
      customerId,
      type: dto.type,
      items: items.map((item) => ({
        variantId: String(item.variantId),
        quantity: item.quantity,
      })),
    });

    return request.toObject();
  }

  /* ================================================================ */
  /* 8. Return requests of one order                                   */
  /* ================================================================ */

  async listForOrder(customerId: string, orderId: string) {
    const owned = await this.orders.exists({ _id: orderId, customerId });
    if (!owned) {
      throw new NotFoundException('Order not found');
    }

    const items = await this.returns
      .find({ orderId, customerId })
      .sort({ createdAt: -1 })
      .lean();

    return { items };
  }

  /* ================================================================ */
  /* 9. One return request                                             */
  /* ================================================================ */

  async getOwn(customerId: string, returnId: string) {
    const request = await this.returns.findOne({ _id: returnId, customerId }).lean();

    if (!request) {
      // 404 (not 403) so we do not reveal that the request exists
      throw new NotFoundException('Return request not found');
    }
    return request;
  }

  /* ================================================================ */
  /* Helpers                                                           */
  /* ================================================================ */

  /** Map: variantId -> units already in requests that are still alive. */
  private async requestedQuantities(orderId: string): Promise<Map<string, number>> {
    const requests = await this.returns
      .find({ orderId, status: { $nin: INACTIVE_RETURN_STATUSES } })
      .select('items')
      .lean();

    const quantities = new Map<string, number>();
    for (const request of requests) {
      for (const item of request.items) {
        const key = String(item.variantId);
        quantities.set(key, (quantities.get(key) ?? 0) + item.quantity);
      }
    }
    return quantities;
  }

  /** The cancel did not match: is it "not found" (404) or "too late" (409)? */
  private async whyNotCancellable(customerId: string, orderId: string): Promise<HttpException> {
    const order = await this.orders
      .findOne({ _id: orderId, customerId })
      .select('status')
      .lean();

    if (!order) {
      return new NotFoundException('Order not found');
    }
    if (!canCancelOrder(order)) {
      return new ConflictException(`This order can not be cancelled, it is already ${order.status}`);
    }
    // It was cancellable a moment ago but changed while we were checking
    return new ConflictException('The order changed, please refresh and try again');
  }
}
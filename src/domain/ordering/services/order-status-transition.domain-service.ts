/**
 * Layer: Domain (Ordering)
 */

import { Result } from '../../../shared/kernel';
import { Book } from '../../catalog';
import { Order } from '../entities/order.entity';
import { OrderStatus } from '../value-objects/order-status.value-object';

export interface TransitionOrderStatusParams {
  readonly order: Order;
  readonly nextStatus: OrderStatus;
  readonly catalogBooks: ReadonlyArray<Book>;
  readonly nowUtc: Date;
  readonly eventId: string;
}

export interface TransitionOrderStatusOutcome {
  readonly order: Order;
  readonly restockedBooks: ReadonlyArray<Book>;
}

/**
 * Stateless Domain Service coordinating order status transitions
 * and catalog inventory restocking when an order is cancelled.
 */
export class OrderStatusTransitionDomainService {
  public transition(
    params: TransitionOrderStatusParams,
  ): Result<TransitionOrderStatusOutcome> {
    const transitionResult = params.order.transitionStatus(
      params.nextStatus,
      params.nowUtc,
      params.eventId,
    );
    if (transitionResult.isFailure) {
      return Result.fail(transitionResult.error);
    }

    const restockedBooks: Book[] = [];

    if (params.nextStatus.equals(OrderStatus.CANCELLED)) {
      const bookMap = new Map(params.catalogBooks.map((book) => [book.id.value, book]));

      for (const item of params.order.items) {
        const book = bookMap.get(item.bookId.value);
        if (!book) {
          continue;
        }
        const restockResult = book.restock(item.quantity, params.nowUtc);
        if (restockResult.isFailure) {
          return Result.fail(restockResult.error);
        }
        restockedBooks.push(book);
      }
    }

    return Result.ok({
      order: params.order,
      restockedBooks,
    });
  }
}

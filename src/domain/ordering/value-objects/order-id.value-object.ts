/**
 * Layer: Domain (Ordering)
 */

import { Guard, Result, TypedId } from '../../../shared/kernel';
import { OrderErrors } from '../errors/order.errors';

export class OrderId extends TypedId {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<OrderId> {
    if (Guard.isNullOrEmpty(value)) {
      return Result.fail(OrderErrors.InvalidOrderId);
    }
    return Result.ok(new OrderId(value.trim()));
  }

  public static fromTrusted(value: string): OrderId {
    return new OrderId(value);
  }
}

/**
 * Layer: Application (Ordering)
 */

import { OrderErrors } from '../../../domain/ordering';
import { Result, UserId } from '../../../shared/kernel';
import { OrderReadStore } from '../abstractions/order-read-store';
import { OrderDto } from '../dtos/order.dtos';

/**
 * Functional Requirement — Order History: "Users can view their past order history."
 */
export class GetUserOrderByIdUseCase {
  public constructor(private readonly orderReadStore: OrderReadStore) {}

  public async execute(rawUserId: string, orderId: string): Promise<Result<OrderDto>> {
    const userIdResult = UserId.create(rawUserId);
    if (userIdResult.isFailure) return Result.fail(userIdResult.error);

    const order = await this.orderReadStore.findById(orderId);
    if (!order) {
      return Result.fail(OrderErrors.NotFound);
    }

    if (order.userId !== userIdResult.value.value) {
      return Result.fail(OrderErrors.AccessDenied);
    }

    return Result.ok(order);
  }
}

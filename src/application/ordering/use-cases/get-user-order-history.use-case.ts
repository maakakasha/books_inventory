/**
 * Layer: Application (Ordering)
 */

import { Result, UserId } from '../../../shared/kernel';
import { OrderReadStore } from '../abstractions/order-read-store';
import { OrderDto } from '../dtos/order.dtos';

/**
 * Functional Requirement — Order History: "Users can view their past order history."
 */
export class GetUserOrderHistoryUseCase {
  public constructor(private readonly orderReadStore: OrderReadStore) {}

  public async execute(rawUserId: string): Promise<Result<ReadonlyArray<OrderDto>>> {
    const userIdResult = UserId.create(rawUserId);
    if (userIdResult.isFailure) return Result.fail(userIdResult.error);

    const orders = await this.orderReadStore.findByUserId(userIdResult.value.value);
    return Result.ok(orders);
  }
}

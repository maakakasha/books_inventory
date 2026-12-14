/**
 * Layer: Application (Ordering)
 */

import { OrderStatus } from '../../../domain/ordering';
import { Result } from '../../../shared/kernel';
import { OrderReadStore } from '../abstractions/order-read-store';
import { AdminOrdersFilterInput, OrderDto } from '../dtos/order.dtos';

/**
 * Functional Requirement — Admin Order Management: "The admin can view all orders across all users."
 */
export class GetAllOrdersForAdminUseCase {
  public constructor(private readonly orderReadStore: OrderReadStore) {}

  public async execute(
    filter?: AdminOrdersFilterInput,
  ): Promise<Result<ReadonlyArray<OrderDto>>> {
    let normalizedStatus: string | undefined;
    if (filter?.status && filter.status.trim().length > 0) {
      const statusResult = OrderStatus.create(filter.status);
      if (statusResult.isFailure) {
        return Result.fail(statusResult.error);
      }
      normalizedStatus = statusResult.value.value;
    }

    const orders = await this.orderReadStore.findAll({
      status: normalizedStatus,
      userId: filter?.userId?.trim() || undefined,
    });
    return Result.ok(orders);
  }
}

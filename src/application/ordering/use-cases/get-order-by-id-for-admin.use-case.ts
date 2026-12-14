/**
 * Layer: Application (Ordering)
 */

import { OrderErrors } from '../../../domain/ordering';
import { Result } from '../../../shared/kernel';
import { OrderReadStore } from '../abstractions/order-read-store';
import { OrderDto } from '../dtos/order.dtos';

/**
 * Functional Requirement — Admin Order Management: "The admin can view all orders across all users."
 */
export class GetOrderByIdForAdminUseCase {
  public constructor(private readonly orderReadStore: OrderReadStore) {}

  public async execute(orderId: string): Promise<Result<OrderDto>> {
    const order = await this.orderReadStore.findById(orderId);
    if (!order) {
      return Result.fail(OrderErrors.NotFound);
    }
    return Result.ok(order);
  }
}

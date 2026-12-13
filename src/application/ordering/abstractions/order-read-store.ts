/**
 * Layer: Application (Ordering)
 */

import { AdminOrdersFilterInput, OrderDto } from '../dtos/order.dtos';

export abstract class OrderReadStore {
  public abstract findByUserId(userId: string): Promise<ReadonlyArray<OrderDto>>;
  public abstract findAll(filter?: AdminOrdersFilterInput): Promise<ReadonlyArray<OrderDto>>;
  public abstract findById(orderId: string): Promise<OrderDto | null>;
}

/**
 * Layer: Domain (Ordering)
 */

import { Order } from '../entities/order.entity';
import { OrderId } from '../value-objects/order-id.value-object';

export abstract class OrderRepository {
  public abstract findById(id: OrderId): Promise<Order | null>;
  public abstract save(order: Order): Promise<void>;
}

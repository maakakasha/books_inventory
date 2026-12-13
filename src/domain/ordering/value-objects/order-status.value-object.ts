/**
 * Layer: Domain (Ordering)
 */

import { Result, ValueObject } from '../../../shared/kernel';
import { OrderErrors } from '../errors/order.errors';

export type OrderStatusValue = 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED';

const ALLOWED_TRANSITIONS: Readonly<Record<OrderStatusValue, ReadonlySet<OrderStatusValue>>> = {
  PENDING: new Set<OrderStatusValue>(['CONFIRMED', 'CANCELLED']),
  CONFIRMED: new Set<OrderStatusValue>(['DELIVERED', 'CANCELLED']),
  DELIVERED: new Set<OrderStatusValue>([]),
  CANCELLED: new Set<OrderStatusValue>([]),
};

export class OrderStatus extends ValueObject<{ value: OrderStatusValue }> {
  public static readonly PENDING = new OrderStatus('PENDING');
  public static readonly CONFIRMED = new OrderStatus('CONFIRMED');
  public static readonly DELIVERED = new OrderStatus('DELIVERED');
  public static readonly CANCELLED = new OrderStatus('CANCELLED');

  private constructor(value: OrderStatusValue) {
    super({ value });
  }

  public get value(): OrderStatusValue {
    return this.props.value;
  }

  public static create(raw: string): Result<OrderStatus> {
    const normalized = raw.trim().toUpperCase();
    switch (normalized) {
      case 'PENDING':
        return Result.ok(OrderStatus.PENDING);
      case 'CONFIRMED':
        return Result.ok(OrderStatus.CONFIRMED);
      case 'DELIVERED':
        return Result.ok(OrderStatus.DELIVERED);
      case 'CANCELLED':
        return Result.ok(OrderStatus.CANCELLED);
      default:
        return Result.fail(OrderErrors.InvalidStatus);
    }
  }

  // --- Business Behavior ---

  public canTransitionTo(next: OrderStatus): boolean {
    return ALLOWED_TRANSITIONS[this.props.value].has(next.value);
  }
}

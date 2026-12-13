/**
 * Layer: Domain (Ordering)
 */

import { IDomainEvent } from '../../../shared/kernel';
import { OrderStatusValue } from '../value-objects/order-status.value-object';
import { PaymentMethodValue } from '../value-objects/payment-method.value-object';

export class OrderPlacedDomainEvent implements IDomainEvent {
  public readonly eventName = 'OrderPlacedDomainEvent';

  public constructor(
    public readonly eventId: string,
    public readonly occurredOnUtc: Date,
    public readonly orderId: string,
    public readonly userId: string,
    public readonly totalAmountCents: number,
    public readonly currency: string,
    public readonly paymentMethod: PaymentMethodValue,
  ) {}
}

export class OrderStatusChangedDomainEvent implements IDomainEvent {
  public readonly eventName = 'OrderStatusChangedDomainEvent';

  public constructor(
    public readonly eventId: string,
    public readonly occurredOnUtc: Date,
    public readonly orderId: string,
    public readonly previousStatus: OrderStatusValue,
    public readonly newStatus: OrderStatusValue,
  ) {}
}

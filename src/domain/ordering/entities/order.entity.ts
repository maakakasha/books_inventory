/**
 * Layer: Domain (Ordering)
 */

import { Entity, Money, Result, UserId } from '../../../shared/kernel';
import { OrderErrors } from '../errors/order.errors';
import {
  OrderPlacedDomainEvent,
  OrderStatusChangedDomainEvent,
} from '../events/order.domain-events';
import { OrderId } from '../value-objects/order-id.value-object';
import { OrderItem } from '../value-objects/order-item.value-object';
import { OrderStatus } from '../value-objects/order-status.value-object';
import { PaymentMethod } from '../value-objects/payment-method.value-object';
import { ShippingAddress } from '../value-objects/shipping-address.value-object';

export interface ReconstituteOrderProps {
  readonly id: OrderId;
  readonly userId: UserId;
  readonly items: ReadonlyArray<OrderItem>;
  readonly totalAmount: Money;
  readonly paymentMethod: PaymentMethod;
  readonly status: OrderStatus;
  readonly shippingAddress: ShippingAddress;
  readonly placedAtUtc: Date;
  readonly updatedAtUtc: Date;
}

export class Order extends Entity<OrderId> {
  private readonly _userId: UserId;
  private readonly _items: ReadonlyArray<OrderItem>;
  private readonly _totalAmount: Money;
  private readonly _paymentMethod: PaymentMethod;
  private _status: OrderStatus;
  private readonly _shippingAddress: ShippingAddress;
  private readonly _placedAtUtc: Date;
  private _updatedAtUtc: Date;

  private constructor(props: ReconstituteOrderProps) {
    super(props.id);
    this._userId = props.userId;
    this._items = Object.freeze([...props.items]);
    this._totalAmount = props.totalAmount;
    this._paymentMethod = props.paymentMethod;
    this._status = props.status;
    this._shippingAddress = props.shippingAddress;
    this._placedAtUtc = props.placedAtUtc;
    this._updatedAtUtc = props.updatedAtUtc;
  }

  public get userId(): UserId {
    return this._userId;
  }

  public get items(): ReadonlyArray<OrderItem> {
    return this._items;
  }

  public get totalAmount(): Money {
    return this._totalAmount;
  }

  public get paymentMethod(): PaymentMethod {
    return this._paymentMethod;
  }

  public get status(): OrderStatus {
    return this._status;
  }

  public get shippingAddress(): ShippingAddress {
    return this._shippingAddress;
  }

  public get placedAtUtc(): Date {
    return this._placedAtUtc;
  }

  public get updatedAtUtc(): Date {
    return this._updatedAtUtc;
  }

  /** Functional Requirement — Cash-Only Orders: "Users can place orders using cash only (payment integration is not required at this stage)." */
  public static place(params: {
    id: OrderId;
    userId: UserId;
    items: ReadonlyArray<OrderItem>;
    paymentMethod: PaymentMethod;
    shippingAddress: ShippingAddress;
    nowUtc: Date;
    eventId: string;
  }): Result<Order> {
    if (params.items.length === 0) {
      return Result.fail(OrderErrors.EmptyItems);
    }

    let runningTotal = Money.zero(params.items[0].unitPrice.currency);
    for (const item of params.items) {
      const added = runningTotal.add(item.lineTotal);
      if (added.isFailure) {
        return Result.fail(added.error);
      }
      runningTotal = added.value;
    }

    const order = new Order({
      id: params.id,
      userId: params.userId,
      items: params.items,
      totalAmount: runningTotal,
      paymentMethod: params.paymentMethod,
      status: OrderStatus.PENDING,
      shippingAddress: params.shippingAddress,
      placedAtUtc: params.nowUtc,
      updatedAtUtc: params.nowUtc,
    });

    order.raiseDomainEvent(
      new OrderPlacedDomainEvent(
        params.eventId,
        params.nowUtc,
        order.id.value,
        order.userId.value,
        order.totalAmount.amountCents,
        order.totalAmount.currency,
        order.paymentMethod.value,
      ),
    );

    return Result.ok(order);
  }

  public static reconstitute(props: ReconstituteOrderProps): Order {
    return new Order(props);
  }

  // --- Business Behavior ---

  /** Supports — Admin Order Management: "The admin can view all orders across all users." */
  public transitionStatus(nextStatus: OrderStatus, nowUtc: Date, eventId: string): Result<void> {
    if (!this._status.canTransitionTo(nextStatus)) {
      return Result.fail(
        OrderErrors.InvalidStatusTransition(this._status.value, nextStatus.value),
      );
    }

    const previous = this._status;
    this._status = nextStatus;
    this._updatedAtUtc = nowUtc;

    this.raiseDomainEvent(
      new OrderStatusChangedDomainEvent(
        eventId,
        nowUtc,
        this.id.value,
        previous.value,
        nextStatus.value,
      ),
    );

    return Result.ok(undefined);
  }
}

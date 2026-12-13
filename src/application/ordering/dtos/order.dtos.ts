/**
 * Layer: Application (Ordering)
 */

import { OrderStatusValue, PaymentMethodValue } from '../../../domain/ordering';

export interface PlaceOrderInput {
  readonly userId: string;
  readonly shippingAddress: string;
  readonly paymentMethod?: string;
}

export interface UpdateOrderStatusInput {
  readonly orderId: string;
  readonly status: string;
}

export interface AdminOrdersFilterInput {
  readonly status?: string;
  readonly userId?: string;
}

export interface OrderItemDto {
  readonly bookId: string;
  readonly bookTitle: string;
  readonly bookAuthor: string;
  readonly unitPrice: number;
  readonly unitPriceCents: number;
  readonly currency: string;
  readonly quantity: number;
  readonly lineTotal: number;
  readonly lineTotalCents: number;
}

export interface OrderDto {
  readonly id: string;
  readonly userId: string;
  readonly userEmail: string;
  readonly userFullName: string;
  readonly status: OrderStatusValue;
  readonly paymentMethod: PaymentMethodValue;
  readonly shippingAddress: string;
  readonly totalAmount: number;
  readonly totalAmountCents: number;
  readonly currency: string;
  readonly items: ReadonlyArray<OrderItemDto>;
  readonly placedAtUtc: string;
  readonly updatedAtUtc: string;
}

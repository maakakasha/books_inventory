/**
 * Layer: Domain (Ordering)
 */

import { DomainError } from '../../../shared/kernel';

export class OrderErrors {
  public static readonly InvalidOrderId = DomainError.validation(
    'Order.InvalidOrderId',
    'Order ID must not be empty.',
  );

  public static readonly UnsupportedPaymentMethod = DomainError.businessRule(
    'Order.UnsupportedPaymentMethod',
    'Only cash payments (CASH) are supported. Online payment gateways are not supported.',
  );

  public static readonly InvalidShippingAddress = DomainError.validation(
    'Order.InvalidShippingAddress',
    'Shipping address must be between 5 and 300 characters.',
  );

  public static readonly InvalidStatus = DomainError.validation(
    'Order.InvalidStatus',
    'Order status must be one of PENDING, CONFIRMED, DELIVERED, or CANCELLED.',
  );

  public static readonly InvalidStatusTransition = (from: string, to: string): DomainError =>
    DomainError.businessRule(
      'Order.InvalidStatusTransition',
      `Cannot transition order status from ${from} to ${to}.`,
    );

  public static readonly EmptyItems = DomainError.businessRule(
    'Order.EmptyItems',
    'An order must contain at least one book.',
  );

  public static readonly BookUnavailable = (bookId: string): DomainError =>
    DomainError.businessRule(
      'Order.BookUnavailable',
      `Book "${bookId}" in your cart is no longer available in the catalog.`,
    );

  public static readonly NotFound = DomainError.notFound(
    'Order.NotFound',
    'The requested order was not found.',
  );

  public static readonly AccessDenied = DomainError.forbidden(
    'Order.AccessDenied',
    'You do not have permission to view this order.',
  );
}

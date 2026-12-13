/**
 * Layer: Domain (Cart)
 */

import { DomainError } from '../../../shared/kernel';

export class CartErrors {
  public static readonly InvalidCartId = DomainError.validation(
    'Cart.InvalidCartId',
    'Cart ID must not be empty.',
  );

  public static readonly InvalidQuantity = DomainError.validation(
    'Cart.InvalidQuantity',
    'Cart item quantity must be a positive integer between 1 and 99.',
  );

  public static readonly ItemNotFound = DomainError.notFound(
    'Cart.ItemNotFound',
    'The specified book is not in your shopping cart.',
  );

  public static readonly EmptyCart = DomainError.businessRule(
    'Cart.EmptyCart',
    'Shopping cart is empty.',
  );

  public static readonly ExceedsAvailableStock = (
    requested: number,
    available: number,
  ): DomainError =>
    DomainError.businessRule(
      'Cart.ExceedsAvailableStock',
      `Requested quantity (${requested}) exceeds available stock (${available}).`,
    );
}

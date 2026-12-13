/**
 * Layer: Domain (Cart)
 */

import { BookId, ValueObject } from '../../../shared/kernel';
import { CartItemQuantity } from './cart-item-quantity.value-object';

export interface CartItemProps extends Record<string, unknown> {
  readonly bookId: string;
  readonly quantity: number;
}

// Cart items are entities; they're uniquely identified
export class CartItem extends ValueObject<CartItemProps> {
  private readonly _bookId: BookId;
  private readonly _quantity: CartItemQuantity;

  private constructor(bookId: BookId, quantity: CartItemQuantity) {
    super({ bookId: bookId.value, quantity: quantity.value });
    this._bookId = bookId;
    this._quantity = quantity;
  }

  public get bookId(): BookId {
    return this._bookId;
  }

  public get quantity(): CartItemQuantity {
    return this._quantity;
  }

  public static create(bookId: BookId, quantity: CartItemQuantity): CartItem {
    return new CartItem(bookId, quantity);
  }
}

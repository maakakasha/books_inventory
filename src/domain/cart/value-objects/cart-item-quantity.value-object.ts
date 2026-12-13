/**
 * Layer: Domain (Cart)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { CartErrors } from '../errors/cart.errors';

export class CartItemQuantity extends ValueObject<{ value: number }> {
  public static readonly MAX_PER_ITEM = 99;

  private constructor(value: number) {
    super({ value });
  }

  public get value(): number {
    return this.props.value;
  }

  public static create(value: number): Result<CartItemQuantity> {
    if (!Guard.isPositiveInteger(value) || value > CartItemQuantity.MAX_PER_ITEM) {
      return Result.fail(CartErrors.InvalidQuantity);
    }
    return Result.ok(new CartItemQuantity(value));
  }

  public static fromTrusted(value: number): CartItemQuantity {
    return new CartItemQuantity(value);
  }

  // --- Business Behavior ---

  public add(other: CartItemQuantity): Result<CartItemQuantity> {
    return CartItemQuantity.create(this.props.value + other.props.value);
  }
}

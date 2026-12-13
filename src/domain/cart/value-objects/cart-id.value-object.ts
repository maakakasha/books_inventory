/**
 * Layer: Domain (Cart)
 */

import { Guard, Result, TypedId } from '../../../shared/kernel';
import { CartErrors } from '../errors/cart.errors';

export class CartId extends TypedId {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<CartId> {
    if (Guard.isNullOrEmpty(value)) {
      return Result.fail(CartErrors.InvalidCartId);
    }
    return Result.ok(new CartId(value.trim()));
  }

  public static fromTrusted(value: string): CartId {
    return new CartId(value);
  }
}

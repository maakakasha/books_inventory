/**
 * Layer: Domain (Ordering)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { OrderErrors } from '../errors/order.errors';

export class ShippingAddress extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(raw: string): Result<ShippingAddress> {
    if (Guard.isNullOrEmpty(raw) || !Guard.hasLengthBetween(raw, 5, 300)) {
      return Result.fail(OrderErrors.InvalidShippingAddress);
    }
    return Result.ok(new ShippingAddress(raw.trim()));
  }

  public static fromTrusted(value: string): ShippingAddress {
    return new ShippingAddress(value);
  }
}

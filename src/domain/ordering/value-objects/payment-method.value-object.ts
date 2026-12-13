/**
 * Layer: Domain (Ordering)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { OrderErrors } from '../errors/order.errors';

export type PaymentMethodValue = 'CASH';

export class PaymentMethod extends ValueObject<{ value: PaymentMethodValue }> {
  public static readonly CASH = new PaymentMethod('CASH');

  private constructor(value: PaymentMethodValue) {
    super({ value });
  }

  public get value(): PaymentMethodValue {
    return this.props.value;
  }

  public static create(raw?: string): Result<PaymentMethod> {
    if (raw === undefined || Guard.isNullOrEmpty(raw)) {
      return Result.ok(PaymentMethod.CASH);
    }

    const normalized = raw.trim().toUpperCase();
    if (normalized !== 'CASH') {
      return Result.fail(OrderErrors.UnsupportedPaymentMethod);
    }

    return Result.ok(PaymentMethod.CASH);
  }
}

/**
 * Layer: Shared Kernel
 */

import { DomainError } from './domain-error';
import { Guard } from './guard';
import { Result } from './result';
import { ValueObject } from './value-object';

export interface MoneyProps extends Record<string, unknown> {
  readonly amountCents: number;
  readonly currency: string;
}

export class Money extends ValueObject<MoneyProps> {
  public static readonly DEFAULT_CURRENCY = 'USD';

  private constructor(props: MoneyProps) {
    super(props);
  }

  public get amountCents(): number {
    return this.props.amountCents;
  }

  public get currency(): string {
    return this.props.currency;
  }

  public get amount(): number {
    return Number((this.props.amountCents / 100).toFixed(2));
  }

  public static zero(currency: string = Money.DEFAULT_CURRENCY): Money {
    return new Money({ amountCents: 0, currency: currency.toUpperCase() });
  }

  public static fromCents(
    amountCents: number,
    currency: string = Money.DEFAULT_CURRENCY,
  ): Result<Money> {
    if (!Guard.isNonNegativeInteger(amountCents)) {
      return Result.fail(
        DomainError.validation(
          'Money.InvalidAmount',
          'Money amount in cents must be a non-negative integer.',
        ),
      );
    }

    const normalizedCurrency = currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
      return Result.fail(
        DomainError.validation(
          'Money.InvalidCurrency',
          'Currency must be a valid 3-letter ISO code.',
        ),
      );
    }

    return Result.ok(new Money({ amountCents, currency: normalizedCurrency }));
  }

  public static fromMajorUnits(
    amount: number,
    currency: string = Money.DEFAULT_CURRENCY,
  ): Result<Money> {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
      return Result.fail(
        DomainError.validation('Money.InvalidAmount', 'Price must be a non-negative finite number.'),
      );
    }
    const cents = Math.round(amount * 100);
    return Money.fromCents(cents, currency);
  }

  // --- Business Behavior ---

  public add(other: Money): Result<Money> {
    if (this.currency !== other.currency) {
      return Result.fail(
        DomainError.businessRule(
          'Money.CurrencyMismatch',
          `Cannot add amounts in different currencies (${this.currency} vs ${other.currency}).`,
        ),
      );
    }
    return Money.fromCents(this.amountCents + other.amountCents, this.currency);
  }

  public multiply(quantity: number): Result<Money> {
    if (!Guard.isNonNegativeInteger(quantity)) {
      return Result.fail(
        DomainError.validation(
          'Money.InvalidMultiplier',
          'Multiplier must be a non-negative integer.',
        ),
      );
    }
    return Money.fromCents(this.amountCents * quantity, this.currency);
  }
}

/**
 * Layer: Domain (Catalog)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { BookErrors } from '../errors/book.errors';

export class StockQuantity extends ValueObject<{ value: number }> {
  private constructor(value: number) {
    super({ value });
  }

  public get value(): number {
    return this.props.value;
  }

  public static create(value: number): Result<StockQuantity> {
    if (!Guard.isNonNegativeInteger(value)) {
      return Result.fail(BookErrors.InvalidStock);
    }
    return Result.ok(new StockQuantity(value));
  }

  public static fromTrusted(value: number): StockQuantity {
    return new StockQuantity(value);
  }

  // --- Business Behavior ---

  public deduct(amount: number, bookTitle: string): Result<StockQuantity> {
    if (!Guard.isPositiveInteger(amount)) {
      return Result.fail(BookErrors.InvalidQuantity);
    }
    if (amount > this.props.value) {
      return Result.fail(BookErrors.InsufficientStock(bookTitle, amount, this.props.value));
    }
    return Result.ok(new StockQuantity(this.props.value - amount));
  }

  public restock(amount: number): Result<StockQuantity> {
    if (!Guard.isPositiveInteger(amount)) {
      return Result.fail(BookErrors.InvalidQuantity);
    }
    return Result.ok(new StockQuantity(this.props.value + amount));
  }
}

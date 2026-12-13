/**
 * Layer: Domain (Catalog)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { BookErrors } from '../errors/book.errors';

const ISBN_10_OR_13 = /^(?:\d{9}[\dX]|\d{13})$/;

export class Isbn extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(raw: string): Result<Isbn> {
    if (Guard.isNullOrEmpty(raw)) {
      return Result.fail(BookErrors.InvalidIsbn);
    }
    const normalized = raw.replace(/[-\s]/g, '').toUpperCase();
    if (!ISBN_10_OR_13.test(normalized)) {
      return Result.fail(BookErrors.InvalidIsbn);
    }
    return Result.ok(new Isbn(normalized));
  }

  public static fromTrusted(value: string): Isbn {
    return new Isbn(value);
  }
}

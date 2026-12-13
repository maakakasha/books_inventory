/**
 * Layer: Domain (Catalog)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { BookErrors } from '../errors/book.errors';

export class BookTitle extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(raw: string): Result<BookTitle> {
    if (Guard.isNullOrEmpty(raw) || !Guard.hasLengthBetween(raw, 1, 200)) {
      return Result.fail(BookErrors.InvalidTitle);
    }
    return Result.ok(new BookTitle(raw.trim()));
  }

  public static fromTrusted(value: string): BookTitle {
    return new BookTitle(value);
  }
}

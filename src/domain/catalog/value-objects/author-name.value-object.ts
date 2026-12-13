/**
 * Layer: Domain (Catalog)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { BookErrors } from '../errors/book.errors';

export class AuthorName extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(raw: string): Result<AuthorName> {
    if (Guard.isNullOrEmpty(raw) || !Guard.hasLengthBetween(raw, 1, 150)) {
      return Result.fail(BookErrors.InvalidAuthor);
    }
    return Result.ok(new AuthorName(raw.trim()));
  }

  public static fromTrusted(value: string): AuthorName {
    return new AuthorName(value);
  }
}

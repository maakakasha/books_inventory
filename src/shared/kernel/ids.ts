/**
 * Layer: Shared Kernel
 */

import { DomainError } from './domain-error';
import { Guard } from './guard';
import { Result } from './result';
import { TypedId } from './typed-id';

export class UserId extends TypedId {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<UserId> {
    if (Guard.isNullOrEmpty(value)) {
      return Result.fail(DomainError.validation('UserId.Empty', 'User ID must not be empty.'));
    }
    return Result.ok(new UserId(value.trim()));
  }

  public static fromTrusted(value: string): UserId {
    return new UserId(value);
  }
}

export class BookId extends TypedId {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<BookId> {
    if (Guard.isNullOrEmpty(value)) {
      return Result.fail(DomainError.validation('BookId.Empty', 'Book ID must not be empty.'));
    }
    return Result.ok(new BookId(value.trim()));
  }

  public static fromTrusted(value: string): BookId {
    return new BookId(value);
  }
}

/**
 * Layer: Domain (Identity)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { UserErrors } from '../errors/user.errors';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(raw: string): Result<Email> {
    if (Guard.isNullOrEmpty(raw)) {
      return Result.fail(UserErrors.InvalidEmail);
    }
    const normalized = raw.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalized) || normalized.length > 254) {
      return Result.fail(UserErrors.InvalidEmail);
    }
    return Result.ok(new Email(normalized));
  }

  public static fromTrusted(value: string): Email {
    return new Email(value);
  }
}

/**
 * Layer: Domain (Identity)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { UserErrors } from '../errors/user.errors';

export class FullName extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(raw: string): Result<FullName> {
    if (Guard.isNullOrEmpty(raw) || !Guard.hasLengthBetween(raw, 2, 120)) {
      return Result.fail(UserErrors.InvalidFullName);
    }
    return Result.ok(new FullName(raw.trim()));
  }

  public static fromTrusted(value: string): FullName {
    return new FullName(value);
  }
}

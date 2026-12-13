/**
 * Layer: Domain (Identity)
 */

import { Result, ValueObject } from '../../../shared/kernel';
import { UserErrors } from '../errors/user.errors';

export type UserRoleValue = 'CUSTOMER' | 'ADMIN';

const ALLOWED_ROLES: ReadonlySet<UserRoleValue> = new Set(['CUSTOMER', 'ADMIN']);

export class UserRole extends ValueObject<{ value: UserRoleValue }> {
  public static readonly CUSTOMER = new UserRole('CUSTOMER');
  public static readonly ADMIN = new UserRole('ADMIN');

  private constructor(value: UserRoleValue) {
    super({ value });
  }

  public get value(): UserRoleValue {
    return this.props.value;
  }

  public static create(raw: string): Result<UserRole> {
    const normalized = raw.trim().toUpperCase() as UserRoleValue;
    if (!ALLOWED_ROLES.has(normalized)) {
      return Result.fail(UserErrors.InvalidRole);
    }
    return Result.ok(normalized === 'ADMIN' ? UserRole.ADMIN : UserRole.CUSTOMER);
  }
}

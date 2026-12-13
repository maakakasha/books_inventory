/**
 * Layer: Domain (Identity)
 */

import { Entity, Result, UserId } from '../../../shared/kernel';
import { UserRegisteredDomainEvent } from '../events/user-registered.domain-event';
import { Email } from '../value-objects/email.value-object';
import { FullName } from '../value-objects/full-name.value-object';
import { UserRole } from '../value-objects/user-role.value-object';

export interface ReconstituteUserProps {
  readonly id: UserId;
  readonly email: Email;
  readonly fullName: FullName;
  readonly passwordHash: string;
  readonly role: UserRole;
  readonly createdAtUtc: Date;
}

export class User extends Entity<UserId> {
  private _email: Email;
  private _fullName: FullName;
  private _passwordHash: string;
  private _role: UserRole;
  private readonly _createdAtUtc: Date;

  private constructor(props: ReconstituteUserProps) {
    super(props.id);
    this._email = props.email;
    this._fullName = props.fullName;
    this._passwordHash = props.passwordHash;
    this._role = props.role;
    this._createdAtUtc = props.createdAtUtc;
  }

  public get email(): Email {
    return this._email;
  }

  public get fullName(): FullName {
    return this._fullName;
  }

  public get passwordHash(): string {
    return this._passwordHash;
  }

  public get role(): UserRole {
    return this._role;
  }

  public get createdAtUtc(): Date {
    return this._createdAtUtc;
  }

  // --- Business Behavior ---

  /** Supporting Subdomain (Identity): register a new user account. */
  public static register(params: {
    id: UserId;
    email: Email;
    fullName: FullName;
    passwordHash: string;
    role: UserRole;
    nowUtc: Date;
    eventId: string;
  }): Result<User> {
    const user = new User({
      id: params.id,
      email: params.email,
      fullName: params.fullName,
      passwordHash: params.passwordHash,
      role: params.role,
      createdAtUtc: params.nowUtc,
    });

    user.raiseDomainEvent(
      new UserRegisteredDomainEvent(
        params.eventId,
        params.nowUtc,
        user.id.value,
        user.email.value,
        user.role.value,
      ),
    );

    return Result.ok(user);
  }

  public static reconstitute(props: ReconstituteUserProps): User {
    return new User(props);
  }
}

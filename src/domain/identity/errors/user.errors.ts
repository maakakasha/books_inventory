/**
 * Layer: Domain (Identity)
 */

import { DomainError } from '../../../shared/kernel';

export class UserErrors {
  public static readonly InvalidEmail = DomainError.validation(
    'User.InvalidEmail',
    'Email address must be a valid email format.',
  );

  public static readonly InvalidFullName = DomainError.validation(
    'User.InvalidFullName',
    'Full name must be between 2 and 120 characters.',
  );

  public static readonly InvalidRole = DomainError.validation(
    'User.InvalidRole',
    'Role must be either CUSTOMER or ADMIN.',
  );

  public static readonly WeakPassword = DomainError.validation(
    'User.WeakPassword',
    'Password must be at least 8 characters long.',
  );

  public static readonly DuplicateEmail = DomainError.conflict(
    'User.DuplicateEmail',
    'A user with this email address already exists.',
  );

  public static readonly InvalidCredentials = DomainError.unauthorized(
    'User.InvalidCredentials',
    'Invalid email or password.',
  );

  public static readonly NotFound = DomainError.notFound(
    'User.NotFound',
    'The requested user was not found.',
  );
}

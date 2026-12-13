/**
 * Layer: Application (Identity)
 */

import { UserRoleValue } from '../../../domain/identity';

export interface RegisterUserInput {
  readonly email: string;
  readonly fullName: string;
  readonly password: string;
}

export interface LoginInput {
  readonly email: string;
  readonly password: string;
}

export interface UserProfileDto {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: UserRoleValue;
  readonly createdAtUtc: string;
}

export interface AuthResponseDto {
  readonly accessToken: string;
  readonly user: UserProfileDto;
}

/**
 * Layer: Application (Identity)
 */

import { User } from '../../../domain/identity';
import { UserProfileDto } from '../dtos/auth.dtos';

export function toUserProfileDto(user: User): UserProfileDto {
  return {
    id: user.id.value,
    email: user.email.value,
    fullName: user.fullName.value,
    role: user.role.value,
    createdAtUtc: user.createdAtUtc.toISOString(),
  };
}

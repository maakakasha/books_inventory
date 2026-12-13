/**
 * Layer: Presentation (HTTP Common)
 */

import { SetMetadata } from '@nestjs/common';
import { UserRoleValue } from '../../../domain/identity';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRoleValue[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

/**
 * Layer: Application (Identity)
 */

import { UserRoleValue } from '../../../domain/identity';

export interface AuthTokenPayload {
  readonly sub: string;
  readonly email: string;
  readonly role: UserRoleValue;
}

export abstract class TokenService {
  public abstract sign(payload: AuthTokenPayload): Promise<string>;
  public abstract verify(token: string): Promise<AuthTokenPayload | null>;
}

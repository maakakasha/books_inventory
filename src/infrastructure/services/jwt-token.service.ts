/**
 * Layer: Infrastructure (Services)
 */

import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  AuthTokenPayload,
  TokenService,
} from '../../application/identity/abstractions/token-service';

@Injectable()
export class JwtTokenService extends TokenService {
  public constructor(private readonly jwtService: JwtService) {
    super();
  }

  public async sign(payload: AuthTokenPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }

  public async verify(token: string): Promise<AuthTokenPayload | null> {
    try {
      return await this.jwtService.verifyAsync<AuthTokenPayload>(token);
    } catch {
      return null;
    }
  }
}

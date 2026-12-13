/**
 * Layer: Presentation (HTTP Common)
 */

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { TokenService } from '../../../application/identity/abstractions/token-service';
import { AuthenticatedRequest } from '../decorators/current-user.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  public constructor(private readonly tokenService: TokenService) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException({
        code: 'Auth.MissingToken',
        message: 'Authorization Bearer token is required.',
      });
    }

    const payload = await this.tokenService.verify(token);
    if (!payload) {
      throw new UnauthorizedException({
        code: 'Auth.InvalidToken',
        message: 'Invalid or expired authentication token.',
      });
    }

    (request as AuthenticatedRequest).user = payload;
    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const header = request.headers.authorization;
    if (!header) {
      return null;
    }
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return null;
    }
    return token.trim();
  }
}

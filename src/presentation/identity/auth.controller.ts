/**
 * Layer: Presentation (Identity)
 */

import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { AuthTokenPayload } from '../../application/identity/abstractions/token-service';
import { AuthResponseDto, UserProfileDto } from '../../application/identity/dtos/auth.dtos';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { unwrapResultOrThrow } from '../common/result-http.mapper';
import { AuthService } from './auth.service';
import { LoginRequestDto, RegisterRequestDto } from './dtos/auth-request.dto';

@Controller('auth')
export class AuthController {
  public constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  public async register(@Body() body: RegisterRequestDto): Promise<AuthResponseDto> {
    const result = await this.authService.registerCustomer({
      email: body.email,
      fullName: body.fullName,
      password: body.password,
    });
    return unwrapResultOrThrow(result);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  public async login(@Body() body: LoginRequestDto): Promise<AuthResponseDto> {
    const result = await this.authService.login({
      email: body.email,
      password: body.password,
    });
    return unwrapResultOrThrow(result);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  public async getProfile(@CurrentUser() user: AuthTokenPayload): Promise<UserProfileDto> {
    const result = await this.authService.getProfile(user.sub);
    return unwrapResultOrThrow(result);
  }
}

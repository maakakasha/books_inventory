/**
 * Layer: Presentation (Identity - NestJS Module Facade)
 */

import { Injectable } from '@nestjs/common';
import {
  AuthResponseDto,
  LoginInput,
  RegisterUserInput,
  UserProfileDto,
} from '../../application/identity/dtos/auth.dtos';
import { GetUserProfileUseCase } from '../../application/identity/use-cases/get-user-profile.use-case';
import { LoginUseCase } from '../../application/identity/use-cases/login.use-case';
import { RegisterCustomerUseCase } from '../../application/identity/use-cases/register-customer.use-case';
import { Result } from '../../shared/kernel';

@Injectable()
export class AuthService {
  public constructor(
    private readonly registerCustomerUseCase: RegisterCustomerUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly getUserProfileUseCase: GetUserProfileUseCase,
  ) {}

  public registerCustomer(input: RegisterUserInput): Promise<Result<AuthResponseDto>> {
    return this.registerCustomerUseCase.execute(input);
  }

  public login(input: LoginInput): Promise<Result<AuthResponseDto>> {
    return this.loginUseCase.execute(input);
  }

  public getProfile(userId: string): Promise<Result<UserProfileDto>> {
    return this.getUserProfileUseCase.execute(userId);
  }
}

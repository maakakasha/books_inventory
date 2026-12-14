/**
 * Layer: Application (Identity)
 */

import { Email, UserErrors, UserRepository } from '../../../domain/identity';
import { Result } from '../../../shared/kernel';
import { PasswordHasher } from '../abstractions/password-hasher';
import { TokenService } from '../abstractions/token-service';
import { AuthResponseDto, LoginInput } from '../dtos/auth.dtos';
import { toUserProfileDto } from '../mappers/user-profile.mapper';

/**
 * Supporting Subdomain (Identity): Authenticate a user and issue an access token.
 */
export class LoginUseCase {
  public constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  public async execute(input: LoginInput): Promise<Result<AuthResponseDto>> {
    const emailResult = Email.create(input.email);
    if (emailResult.isFailure) {
      return Result.fail(UserErrors.InvalidCredentials);
    }

    const user = await this.userRepository.findByEmail(emailResult.value);
    if (!user) {
      return Result.fail(UserErrors.InvalidCredentials);
    }

    const validPassword = await this.passwordHasher.verify(input.password, user.passwordHash);
    if (!validPassword) {
      return Result.fail(UserErrors.InvalidCredentials);
    }

    const accessToken = await this.tokenService.sign({
      sub: user.id.value,
      email: user.email.value,
      role: user.role.value,
    });

    return Result.ok({
      accessToken,
      user: toUserProfileDto(user),
    });
  }
}

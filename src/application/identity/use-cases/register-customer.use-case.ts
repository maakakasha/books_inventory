/**
 * Layer: Application (Identity)
 */

import {
  Email,
  FullName,
  User,
  UserErrors,
  UserRepository,
  UserRole,
} from '../../../domain/identity';
import { DomainEventPublisher, UnitOfWork } from '../../../shared/application';
import { DateTimeProvider, IdGenerator, Result, UserId } from '../../../shared/kernel';
import { PasswordHasher } from '../abstractions/password-hasher';
import { TokenService } from '../abstractions/token-service';
import { AuthResponseDto, RegisterUserInput } from '../dtos/auth.dtos';
import { toUserProfileDto } from '../mappers/user-profile.mapper';

export class RegisterCustomerUseCase {
  public constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  public async execute(input: RegisterUserInput): Promise<Result<AuthResponseDto>> {
    const emailResult = Email.create(input.email);
    if (emailResult.isFailure) {
      return Result.fail(emailResult.error);
    }

    const fullNameResult = FullName.create(input.fullName);
    if (fullNameResult.isFailure) {
      return Result.fail(fullNameResult.error);
    }

    if (!input.password || input.password.length < 8) {
      return Result.fail(UserErrors.WeakPassword);
    }

    // Deliberate Application-layer logic leak (Purity + Performance):
    // Query repository directly for email uniqueness so User remains pure and synchronous.
    const existing = await this.userRepository.findByEmail(emailResult.value);
    if (existing) {
      return Result.fail(UserErrors.DuplicateEmail);
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const nowUtc = this.clock.utcNow();
    const userId = UserId.fromTrusted(this.idGenerator.generate());

    const userResult = User.register({
      id: userId,
      email: emailResult.value,
      fullName: fullNameResult.value,
      passwordHash,
      role: UserRole.CUSTOMER,
      nowUtc,
      eventId: this.idGenerator.generate(),
    });

    if (userResult.isFailure) {
      return Result.fail(userResult.error);
    }

    const user = userResult.value;
    await this.userRepository.save(user);
    await this.unitOfWork.saveChangesAsync();

    const events = user.domainEvents;
    user.clearDomainEvents();
    await this.eventPublisher.publishAsync(events);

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

/**
 * Layer: Composition Root (NestJS Module)
 */

import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PasswordHasher } from '../application/identity/abstractions/password-hasher';
import { TokenService } from '../application/identity/abstractions/token-service';
import { GetUserProfileUseCase } from '../application/identity/use-cases/get-user-profile.use-case';
import { LoginUseCase } from '../application/identity/use-cases/login.use-case';
import { RegisterCustomerUseCase } from '../application/identity/use-cases/register-customer.use-case';
import { UserRepository } from '../domain/identity';
import { SqliteUserRepository } from '../infrastructure/persistence/sqlite/repositories/sqlite-user.repository';
import { JwtTokenService } from '../infrastructure/services/jwt-token.service';
import { ScryptPasswordHasher } from '../infrastructure/services/scrypt-password-hasher.service';
import { JwtAuthGuard } from '../presentation/common/guards/jwt-auth.guard';
import { RolesGuard } from '../presentation/common/guards/roles.guard';
import { AuthController } from '../presentation/identity/auth.controller';
import { AuthService } from '../presentation/identity/auth.service';
import { DomainEventPublisher, UnitOfWork } from '../shared/application';
import { DateTimeProvider, IdGenerator } from '../shared/kernel';

@Global()
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'books-inventory-dev-secret-change-in-prod',
      signOptions: { expiresIn: '24h' },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthGuard,
    RolesGuard,
    { provide: UserRepository, useClass: SqliteUserRepository },
    { provide: PasswordHasher, useClass: ScryptPasswordHasher },
    { provide: TokenService, useClass: JwtTokenService },
    {
      provide: RegisterCustomerUseCase,
      useFactory: (
        userRepository: UserRepository,
        passwordHasher: PasswordHasher,
        tokenService: TokenService,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
        idGenerator: IdGenerator,
        eventPublisher: DomainEventPublisher,
      ) =>
        new RegisterCustomerUseCase(
          userRepository,
          passwordHasher,
          tokenService,
          unitOfWork,
          clock,
          idGenerator,
          eventPublisher,
        ),
      inject: [
        UserRepository,
        PasswordHasher,
        TokenService,
        UnitOfWork,
        DateTimeProvider,
        IdGenerator,
        DomainEventPublisher,
      ],
    },
    {
      provide: LoginUseCase,
      useFactory: (
        userRepository: UserRepository,
        passwordHasher: PasswordHasher,
        tokenService: TokenService,
      ) => new LoginUseCase(userRepository, passwordHasher, tokenService),
      inject: [UserRepository, PasswordHasher, TokenService],
    },
    {
      provide: GetUserProfileUseCase,
      useFactory: (userRepository: UserRepository) => new GetUserProfileUseCase(userRepository),
      inject: [UserRepository],
    },
  ],
  exports: [
    AuthService,
    UserRepository,
    PasswordHasher,
    TokenService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class IdentityModule {}

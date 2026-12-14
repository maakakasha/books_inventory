/**
 * Layer: Application (Identity)
 */

import { UserErrors, UserRepository } from '../../../domain/identity';
import { Result, UserId } from '../../../shared/kernel';
import { UserProfileDto } from '../dtos/auth.dtos';
import { toUserProfileDto } from '../mappers/user-profile.mapper';

/**
 * Supporting Subdomain (Identity): Retrieve the authenticated user's profile.
 */
export class GetUserProfileUseCase {
  public constructor(private readonly userRepository: UserRepository) {}

  public async execute(rawUserId: string): Promise<Result<UserProfileDto>> {
    const userIdResult = UserId.create(rawUserId);
    if (userIdResult.isFailure) {
      return Result.fail(userIdResult.error);
    }

    const user = await this.userRepository.findById(userIdResult.value);
    if (!user) {
      return Result.fail(UserErrors.NotFound);
    }

    return Result.ok(toUserProfileDto(user));
  }
}

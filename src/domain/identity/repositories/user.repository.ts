/**
 * Layer: Domain (Identity)
 */

import { UserId } from '../../../shared/kernel';
import { User } from '../entities/user.entity';
import { Email } from '../value-objects/email.value-object';

export abstract class UserRepository {
  public abstract findById(id: UserId): Promise<User | null>;
  public abstract findByEmail(email: Email): Promise<User | null>;
  public abstract save(user: User): Promise<void>;
}

/**
 * Layer: Domain (Identity)
 */

import { IDomainEvent } from '../../../shared/kernel';
import { UserRoleValue } from '../value-objects/user-role.value-object';

export class UserRegisteredDomainEvent implements IDomainEvent {
  public readonly eventName = 'UserRegisteredDomainEvent';

  public constructor(
    public readonly eventId: string,
    public readonly occurredOnUtc: Date,
    public readonly userId: string,
    public readonly email: string,
    public readonly role: UserRoleValue,
  ) {}
}

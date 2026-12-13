/**
 * Layer: Domain (Catalog)
 */

import { IDomainEvent } from '../../../shared/kernel';

export class BookCreatedDomainEvent implements IDomainEvent {
  public readonly eventName = 'BookCreatedDomainEvent';

  public constructor(
    public readonly eventId: string,
    public readonly occurredOnUtc: Date,
    public readonly bookId: string,
    public readonly title: string,
    public readonly category: string,
  ) {}
}

export class BookUpdatedDomainEvent implements IDomainEvent {
  public readonly eventName = 'BookUpdatedDomainEvent';

  public constructor(
    public readonly eventId: string,
    public readonly occurredOnUtc: Date,
    public readonly bookId: string,
    public readonly title: string,
  ) {}
}

export class BookDeletedDomainEvent implements IDomainEvent {
  public readonly eventName = 'BookDeletedDomainEvent';

  public constructor(
    public readonly eventId: string,
    public readonly occurredOnUtc: Date,
    public readonly bookId: string,
  ) {}
}

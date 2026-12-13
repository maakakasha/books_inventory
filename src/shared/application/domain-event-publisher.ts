/**
 * Layer: Shared (Application Abstraction)
 */

import { IDomainEvent } from '../kernel/domain-event';

export abstract class DomainEventPublisher {
  public abstract publishAsync(events: ReadonlyArray<IDomainEvent>): Promise<void>;
}

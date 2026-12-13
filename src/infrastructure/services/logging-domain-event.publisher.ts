/**
 * Layer: Infrastructure (Services)
 */

import { Injectable, Logger } from '@nestjs/common';
import { DomainEventPublisher } from '../../shared/application';
import { IDomainEvent } from '../../shared/kernel';

@Injectable()
export class LoggingDomainEventPublisher extends DomainEventPublisher {
  private readonly logger = new Logger(LoggingDomainEventPublisher.name);

  public async publishAsync(events: ReadonlyArray<IDomainEvent>): Promise<void> {
    for (const event of events) {
      this.logger.log(`DomainEvent published: ${event.eventName} (id=${event.eventId})`);
    }
  }
}

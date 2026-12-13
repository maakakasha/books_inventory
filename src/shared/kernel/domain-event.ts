/**
 * Layer: Shared Kernel
 */

export interface IDomainEvent {
  readonly eventId: string;
  readonly occurredOnUtc: Date;
  readonly eventName: string;
}

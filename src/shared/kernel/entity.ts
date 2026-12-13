/**
 * Layer: Shared Kernel
 */

import { IDomainEvent } from './domain-event';
import { TypedId } from './typed-id';

export abstract class Entity<TId extends TypedId> {
  private readonly _id: TId;
  private _domainEvents: IDomainEvent[] = [];

  protected constructor(id: TId) {
    this._id = id;
  }

  public get id(): TId {
    return this._id;
  }

  public get domainEvents(): ReadonlyArray<IDomainEvent> {
    return [...this._domainEvents];
  }

  protected raiseDomainEvent(event: IDomainEvent): void {
    this._domainEvents.push(event);
  }

  public clearDomainEvents(): void {
    this._domainEvents = [];
  }

  public equals(other?: Entity<TId> | null): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    if (other === this) {
      return true;
    }
    if (other.constructor !== this.constructor) {
      return false;
    }
    return this._id.equals(other._id);
  }
}

/**
 * Layer: Shared Kernel
 */

import { TypedId } from './typed-id';

export abstract class Entity<TId extends TypedId> {
  private readonly _id: TId;

  protected constructor(id: TId) {
    this._id = id;
  }

  public get id(): TId {
    return this._id;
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

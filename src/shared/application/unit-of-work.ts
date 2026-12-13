/**
 * Layer: Shared (Application Abstraction)
 */

export abstract class UnitOfWork {
  public abstract saveChangesAsync(): Promise<void>;
}

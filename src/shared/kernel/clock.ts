/**
 * Layer: Shared Kernel
 */

export abstract class DateTimeProvider {
  public abstract utcNow(): Date;
}

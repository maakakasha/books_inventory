/**
 * Layer: Shared Kernel
 */

export class Guard {
  public static isNullOrEmpty(value: string | null | undefined): boolean {
    return value === null || value === undefined || value.trim().length === 0;
  }

  public static isPositiveInteger(value: number): boolean {
    return Number.isInteger(value) && value > 0;
  }

  public static isNonNegativeInteger(value: number): boolean {
    return Number.isInteger(value) && value >= 0;
  }

  public static hasLengthBetween(value: string, min: number, max: number): boolean {
    const trimmedLength = value.trim().length;
    return trimmedLength >= min && trimmedLength <= max;
  }
}

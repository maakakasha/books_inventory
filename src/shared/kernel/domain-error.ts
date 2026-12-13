/**
 * Layer: Shared Kernel
 */

export type DomainErrorType =
  | 'Validation'
  | 'NotFound'
  | 'Conflict'
  | 'Unauthorized'
  | 'Forbidden'
  | 'BusinessRule';

export class DomainError {
  public readonly code: string;
  public readonly message: string;
  public readonly type: DomainErrorType;

  private constructor(code: string, message: string, type: DomainErrorType) {
    this.code = code;
    this.message = message;
    this.type = type;
    Object.freeze(this);
  }

  public static validation(code: string, message: string): DomainError {
    return new DomainError(code, message, 'Validation');
  }

  public static notFound(code: string, message: string): DomainError {
    return new DomainError(code, message, 'NotFound');
  }

  public static conflict(code: string, message: string): DomainError {
    return new DomainError(code, message, 'Conflict');
  }

  public static unauthorized(code: string, message: string): DomainError {
    return new DomainError(code, message, 'Unauthorized');
  }

  public static forbidden(code: string, message: string): DomainError {
    return new DomainError(code, message, 'Forbidden');
  }

  public static businessRule(code: string, message: string): DomainError {
    return new DomainError(code, message, 'BusinessRule');
  }
}

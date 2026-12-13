/**
 * Layer: Shared Kernel
 */

import { DomainError } from './domain-error';

export class Result<T> {
  private readonly _isSuccess: boolean;
  private readonly _value?: T;
  private readonly _error?: DomainError;

  private constructor(isSuccess: boolean, value?: T, error?: DomainError) {
    if (isSuccess && error) {
      throw new Error('InvalidOperation: A successful result cannot carry an error.');
    }
    if (!isSuccess && !error) {
      throw new Error('InvalidOperation: A failed result must carry a DomainError.');
    }

    this._isSuccess = isSuccess;
    this._value = value;
    this._error = error;
    Object.freeze(this);
  }

  public get isSuccess(): boolean {
    return this._isSuccess;
  }

  public get isFailure(): boolean {
    return !this._isSuccess;
  }

  public get value(): T {
    if (!this._isSuccess) {
      throw new Error(
        `Cannot retrieve value from a failed Result (${this._error?.code}: ${this._error?.message}).`,
      );
    }
    return this._value as T;
  }

  public get error(): DomainError {
    if (this._isSuccess) {
      throw new Error('Cannot retrieve error from a successful Result.');
    }
    return this._error as DomainError;
  }

  public static ok<U = void>(value?: U): Result<U> {
    return new Result<U>(true, value as U);
  }

  public static fail<U = never>(error: DomainError): Result<U> {
    return new Result<U>(false, undefined, error);
  }

  public static combine(results: ReadonlyArray<Result<unknown>>): Result<void> {
    for (const result of results) {
      if (result.isFailure) {
        return Result.fail<void>(result.error);
      }
    }
    return Result.ok<void>(undefined);
  }
}

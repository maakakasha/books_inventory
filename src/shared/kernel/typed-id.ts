/**
 * Layer: Shared Kernel
 */

import { ValueObject } from './value-object';

export abstract class TypedId extends ValueObject<{ value: string }> {
  protected constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public toString(): string {
    return this.props.value;
  }
}

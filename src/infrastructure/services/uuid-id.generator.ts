/**
 * Layer: Infrastructure (Services)
 */

import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { IdGenerator } from '../../shared/kernel';

@Injectable()
export class UuidIdGenerator extends IdGenerator {
  public generate(): string {
    return randomUUID();
  }
}

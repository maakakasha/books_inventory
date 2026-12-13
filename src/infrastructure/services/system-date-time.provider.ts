/**
 * Layer: Infrastructure (Services)
 */

import { Injectable } from '@nestjs/common';
import { DateTimeProvider } from '../../shared/kernel';

@Injectable()
export class SystemDateTimeProvider extends DateTimeProvider {
  public utcNow(): Date {
    return new Date();
  }
}

/**
 * Layer: Presentation (HTTP Common)
 */

import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { SqliteUnitOfWork } from '../../../infrastructure/persistence/sqlite/sqlite-unit-of-work';

@Injectable()
export class UnitOfWorkMiddleware implements NestMiddleware {
  public constructor(private readonly unitOfWork: SqliteUnitOfWork) {}

  public use(_req: Request, _res: Response, next: NextFunction): void {
    this.unitOfWork.runInContext(() => next());
  }
}

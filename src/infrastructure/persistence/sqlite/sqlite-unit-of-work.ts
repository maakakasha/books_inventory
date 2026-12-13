/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DatabaseSync } from 'node:sqlite';
import { UnitOfWork } from '../../../shared/application';
import { SqliteDatabaseService } from './sqlite-database.service';

export type SqliteWriteOperation = (db: DatabaseSync) => void;

@Injectable()
export class SqliteUnitOfWork extends UnitOfWork {
  private readonly storage = new AsyncLocalStorage<SqliteWriteOperation[]>();
  private fallbackQueue: SqliteWriteOperation[] = [];

  public constructor(private readonly database: SqliteDatabaseService) {
    super();
  }

  public runInContext<T>(fn: () => T): T {
    return this.storage.run([], fn);
  }

  public enqueue(operation: SqliteWriteOperation): void {
    const queue = this.storage.getStore() ?? this.fallbackQueue;
    queue.push(operation);
  }

  public async saveChangesAsync(): Promise<void> {
    const queue = this.storage.getStore() ?? this.fallbackQueue;
    if (queue.length === 0) {
      return;
    }

    const operations = queue.splice(0, queue.length);
    const db = this.database.connection;

    db.exec('BEGIN IMMEDIATE');
    try {
      for (const operation of operations) {
        operation(db);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}

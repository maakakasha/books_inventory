/**
 * Layer: Composition Root (NestJS Module)
 */

import { Global, Module } from '@nestjs/common';
import { SqliteDatabaseService } from '../infrastructure/persistence/sqlite/sqlite-database.service';
import { SqliteUnitOfWork } from '../infrastructure/persistence/sqlite/sqlite-unit-of-work';
import { SystemDateTimeProvider } from '../infrastructure/services/system-date-time.provider';
import { UuidIdGenerator } from '../infrastructure/services/uuid-id.generator';
import { UnitOfWork } from '../shared/application';
import { DateTimeProvider, IdGenerator } from '../shared/kernel';

@Global()
@Module({
  providers: [
    SqliteDatabaseService,
    SqliteUnitOfWork,
    { provide: UnitOfWork, useExisting: SqliteUnitOfWork },
    { provide: DateTimeProvider, useClass: SystemDateTimeProvider },
    { provide: IdGenerator, useClass: UuidIdGenerator },
  ],
  exports: [
    SqliteDatabaseService,
    SqliteUnitOfWork,
    UnitOfWork,
    DateTimeProvider,
    IdGenerator,
  ],
})
export class SharedInfrastructureModule {}

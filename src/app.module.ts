/**
 * Layer: Composition Root (NestJS AppModule)
 */

import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { SqliteSeederService } from './infrastructure/persistence/sqlite/sqlite-seeder.service';
import { CartModule } from './modules/cart.module';
import { CatalogModule } from './modules/catalog.module';
import { IdentityModule } from './modules/identity.module';
import { OrderingModule } from './modules/ordering.module';
import { SharedInfrastructureModule } from './modules/shared-infrastructure.module';
import { UnitOfWorkMiddleware } from './presentation/common/middleware/unit-of-work.middleware';

@Module({
  imports: [
    SharedInfrastructureModule,
    IdentityModule,
    CatalogModule,
    CartModule,
    OrderingModule,
  ],
  providers: [SqliteSeederService],
})
export class AppModule implements NestModule {
  public configure(consumer: MiddlewareConsumer): void {
    consumer.apply(UnitOfWorkMiddleware).forRoutes('*');
  }
}

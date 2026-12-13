/**
 * Layer: Composition Root (NestJS Module)
 */

import { Module } from '@nestjs/common';
import { OrderReadStore } from '../application/ordering/abstractions/order-read-store';
import { GetAllOrdersForAdminUseCase } from '../application/ordering/use-cases/get-all-orders-for-admin.use-case';
import { GetOrderByIdForAdminUseCase } from '../application/ordering/use-cases/get-order-by-id-for-admin.use-case';
import { GetUserOrderByIdUseCase } from '../application/ordering/use-cases/get-user-order-by-id.use-case';
import { GetUserOrderHistoryUseCase } from '../application/ordering/use-cases/get-user-order-history.use-case';
import { PlaceCashOrderUseCase } from '../application/ordering/use-cases/place-cash-order.use-case';
import { UpdateOrderStatusUseCase } from '../application/ordering/use-cases/update-order-status.use-case';
import { ShoppingCartRepository } from '../domain/cart';
import { BookRepository } from '../domain/catalog';
import {
  OrderPlacementDomainService,
  OrderRepository,
  OrderStatusTransitionDomainService,
} from '../domain/ordering';
import { SqliteOrderReadStore } from '../infrastructure/persistence/sqlite/read-stores/sqlite-order.read-store';
import { SqliteOrderRepository } from '../infrastructure/persistence/sqlite/repositories/sqlite-order.repository';
import { AdminOrdersController } from '../presentation/ordering/admin-orders.controller';
import { OrdersController } from '../presentation/ordering/orders.controller';
import { OrdersService } from '../presentation/ordering/orders.service';
import { DomainEventPublisher, UnitOfWork } from '../shared/application';
import { DateTimeProvider, IdGenerator } from '../shared/kernel';
import { CartModule } from './cart.module';
import { CatalogModule } from './catalog.module';

@Module({
  imports: [CatalogModule, CartModule],
  controllers: [OrdersController, AdminOrdersController],
  providers: [
    OrdersService,
    { provide: OrderRepository, useClass: SqliteOrderRepository },
    { provide: OrderReadStore, useClass: SqliteOrderReadStore },
    {
      provide: OrderPlacementDomainService,
      useFactory: () => new OrderPlacementDomainService(),
    },
    {
      provide: OrderStatusTransitionDomainService,
      useFactory: () => new OrderStatusTransitionDomainService(),
    },
    {
      provide: PlaceCashOrderUseCase,
      useFactory: (
        orderRepository: OrderRepository,
        cartRepository: ShoppingCartRepository,
        bookRepository: BookRepository,
        orderReadStore: OrderReadStore,
        orderPlacementDomainService: OrderPlacementDomainService,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
        idGenerator: IdGenerator,
        eventPublisher: DomainEventPublisher,
      ) =>
        new PlaceCashOrderUseCase(
          orderRepository,
          cartRepository,
          bookRepository,
          orderReadStore,
          orderPlacementDomainService,
          unitOfWork,
          clock,
          idGenerator,
          eventPublisher,
        ),
      inject: [
        OrderRepository,
        ShoppingCartRepository,
        BookRepository,
        OrderReadStore,
        OrderPlacementDomainService,
        UnitOfWork,
        DateTimeProvider,
        IdGenerator,
        DomainEventPublisher,
      ],
    },
    {
      provide: UpdateOrderStatusUseCase,
      useFactory: (
        orderRepository: OrderRepository,
        bookRepository: BookRepository,
        orderReadStore: OrderReadStore,
        orderStatusTransitionDomainService: OrderStatusTransitionDomainService,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
        idGenerator: IdGenerator,
        eventPublisher: DomainEventPublisher,
      ) =>
        new UpdateOrderStatusUseCase(
          orderRepository,
          bookRepository,
          orderReadStore,
          orderStatusTransitionDomainService,
          unitOfWork,
          clock,
          idGenerator,
          eventPublisher,
        ),
      inject: [
        OrderRepository,
        BookRepository,
        OrderReadStore,
        OrderStatusTransitionDomainService,
        UnitOfWork,
        DateTimeProvider,
        IdGenerator,
        DomainEventPublisher,
      ],
    },
    {
      provide: GetUserOrderHistoryUseCase,
      useFactory: (orderReadStore: OrderReadStore) =>
        new GetUserOrderHistoryUseCase(orderReadStore),
      inject: [OrderReadStore],
    },
    {
      provide: GetUserOrderByIdUseCase,
      useFactory: (orderReadStore: OrderReadStore) => new GetUserOrderByIdUseCase(orderReadStore),
      inject: [OrderReadStore],
    },
    {
      provide: GetAllOrdersForAdminUseCase,
      useFactory: (orderReadStore: OrderReadStore) =>
        new GetAllOrdersForAdminUseCase(orderReadStore),
      inject: [OrderReadStore],
    },
    {
      provide: GetOrderByIdForAdminUseCase,
      useFactory: (orderReadStore: OrderReadStore) =>
        new GetOrderByIdForAdminUseCase(orderReadStore),
      inject: [OrderReadStore],
    },
  ],
  exports: [OrdersService],
})
export class OrderingModule {}

/**
 * Layer: Composition Root (NestJS Module)
 */

import { Module } from '@nestjs/common';
import { CartReadStore } from '../application/cart/abstractions/cart-read-store';
import { AddCartItemUseCase } from '../application/cart/use-cases/add-cart-item.use-case';
import { ClearCartUseCase } from '../application/cart/use-cases/clear-cart.use-case';
import { GetCartUseCase } from '../application/cart/use-cases/get-cart.use-case';
import { RemoveCartItemUseCase } from '../application/cart/use-cases/remove-cart-item.use-case';
import { UpdateCartItemQuantityUseCase } from '../application/cart/use-cases/update-cart-item-quantity.use-case';
import { ShoppingCartRepository } from '../domain/cart';
import { BookRepository } from '../domain/catalog';
import { SqliteCartReadStore } from '../infrastructure/persistence/sqlite/read-stores/sqlite-cart.read-store';
import { SqliteShoppingCartRepository } from '../infrastructure/persistence/sqlite/repositories/sqlite-shopping-cart.repository';
import { CartController } from '../presentation/cart/cart.controller';
import { CartService } from '../presentation/cart/cart.service';
import { UnitOfWork } from '../shared/application';
import { DateTimeProvider, IdGenerator } from '../shared/kernel';
import { CatalogModule } from './catalog.module';

@Module({
  imports: [CatalogModule],
  controllers: [CartController],
  providers: [
    CartService,
    { provide: ShoppingCartRepository, useClass: SqliteShoppingCartRepository },
    { provide: CartReadStore, useClass: SqliteCartReadStore },
    {
      provide: GetCartUseCase,
      useFactory: (cartReadStore: CartReadStore) => new GetCartUseCase(cartReadStore),
      inject: [CartReadStore],
    },
    {
      provide: AddCartItemUseCase,
      useFactory: (
        cartRepository: ShoppingCartRepository,
        bookRepository: BookRepository,
        cartReadStore: CartReadStore,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
        idGenerator: IdGenerator,
      ) =>
        new AddCartItemUseCase(
          cartRepository,
          bookRepository,
          cartReadStore,
          unitOfWork,
          clock,
          idGenerator,
        ),
      inject: [
        ShoppingCartRepository,
        BookRepository,
        CartReadStore,
        UnitOfWork,
        DateTimeProvider,
        IdGenerator,
      ],
    },
    {
      provide: UpdateCartItemQuantityUseCase,
      useFactory: (
        cartRepository: ShoppingCartRepository,
        bookRepository: BookRepository,
        cartReadStore: CartReadStore,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
      ) =>
        new UpdateCartItemQuantityUseCase(
          cartRepository,
          bookRepository,
          cartReadStore,
          unitOfWork,
          clock,
        ),
      inject: [ShoppingCartRepository, BookRepository, CartReadStore, UnitOfWork, DateTimeProvider],
    },
    {
      provide: RemoveCartItemUseCase,
      useFactory: (
        cartRepository: ShoppingCartRepository,
        cartReadStore: CartReadStore,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
      ) => new RemoveCartItemUseCase(cartRepository, cartReadStore, unitOfWork, clock),
      inject: [ShoppingCartRepository, CartReadStore, UnitOfWork, DateTimeProvider],
    },
    {
      provide: ClearCartUseCase,
      useFactory: (
        cartRepository: ShoppingCartRepository,
        cartReadStore: CartReadStore,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
      ) => new ClearCartUseCase(cartRepository, cartReadStore, unitOfWork, clock),
      inject: [ShoppingCartRepository, CartReadStore, UnitOfWork, DateTimeProvider],
    },
  ],
  exports: [CartService, ShoppingCartRepository, CartReadStore],
})
export class CartModule {}

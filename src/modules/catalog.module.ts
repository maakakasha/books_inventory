/**
 * Layer: Composition Root (NestJS Module)
 */

import { Module } from '@nestjs/common';
import { CatalogReadStore } from '../application/catalog/abstractions/catalog-read-store';
import { BrowseOrSearchBooksUseCase } from '../application/catalog/use-cases/browse-or-search-books.use-case';
import { CreateBookUseCase } from '../application/catalog/use-cases/create-book.use-case';
import { DeleteBookUseCase } from '../application/catalog/use-cases/delete-book.use-case';
import { GetBookByIdUseCase } from '../application/catalog/use-cases/get-book-by-id.use-case';
import { ListCategoriesUseCase } from '../application/catalog/use-cases/list-categories.use-case';
import { UpdateBookUseCase } from '../application/catalog/use-cases/update-book.use-case';
import { BookRepository } from '../domain/catalog';
import { SqliteCatalogReadStore } from '../infrastructure/persistence/sqlite/read-stores/sqlite-catalog.read-store';
import { SqliteBookRepository } from '../infrastructure/persistence/sqlite/repositories/sqlite-book.repository';
import { AdminBooksController } from '../presentation/catalog/admin-books.controller';
import { BooksController } from '../presentation/catalog/books.controller';
import { CatalogService } from '../presentation/catalog/catalog.service';
import { DomainEventPublisher, UnitOfWork } from '../shared/application';
import { DateTimeProvider, IdGenerator } from '../shared/kernel';

@Module({
  controllers: [BooksController, AdminBooksController],
  providers: [
    CatalogService,
    { provide: BookRepository, useClass: SqliteBookRepository },
    { provide: CatalogReadStore, useClass: SqliteCatalogReadStore },
    {
      provide: CreateBookUseCase,
      useFactory: (
        bookRepository: BookRepository,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
        idGenerator: IdGenerator,
        eventPublisher: DomainEventPublisher,
      ) => new CreateBookUseCase(bookRepository, unitOfWork, clock, idGenerator, eventPublisher),
      inject: [BookRepository, UnitOfWork, DateTimeProvider, IdGenerator, DomainEventPublisher],
    },
    {
      provide: UpdateBookUseCase,
      useFactory: (
        bookRepository: BookRepository,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
        idGenerator: IdGenerator,
        eventPublisher: DomainEventPublisher,
      ) => new UpdateBookUseCase(bookRepository, unitOfWork, clock, idGenerator, eventPublisher),
      inject: [BookRepository, UnitOfWork, DateTimeProvider, IdGenerator, DomainEventPublisher],
    },
    {
      provide: DeleteBookUseCase,
      useFactory: (
        bookRepository: BookRepository,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
        idGenerator: IdGenerator,
        eventPublisher: DomainEventPublisher,
      ) => new DeleteBookUseCase(bookRepository, unitOfWork, clock, idGenerator, eventPublisher),
      inject: [BookRepository, UnitOfWork, DateTimeProvider, IdGenerator, DomainEventPublisher],
    },
    {
      provide: BrowseOrSearchBooksUseCase,
      useFactory: (catalogReadStore: CatalogReadStore) =>
        new BrowseOrSearchBooksUseCase(catalogReadStore),
      inject: [CatalogReadStore],
    },
    {
      provide: ListCategoriesUseCase,
      useFactory: (catalogReadStore: CatalogReadStore) =>
        new ListCategoriesUseCase(catalogReadStore),
      inject: [CatalogReadStore],
    },
    {
      provide: GetBookByIdUseCase,
      useFactory: (catalogReadStore: CatalogReadStore) => new GetBookByIdUseCase(catalogReadStore),
      inject: [CatalogReadStore],
    },
  ],
  exports: [CatalogService, BookRepository, CatalogReadStore],
})
export class CatalogModule {}

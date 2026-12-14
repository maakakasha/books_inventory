/**
 * Layer: Composition Root (NestJS Module)
 */

import { Module } from '@nestjs/common';
import { CatalogReadStore } from '../application/catalog/abstractions/catalog-read-store';
import { BrowseBooksByCategoryUseCase } from '../application/catalog/use-cases/browse-books-by-category.use-case';
import { CreateBookUseCase } from '../application/catalog/use-cases/create-book.use-case';
import { DeleteBookUseCase } from '../application/catalog/use-cases/delete-book.use-case';
import { GetBookByIdUseCase } from '../application/catalog/use-cases/get-book-by-id.use-case';
import { ListCategoriesUseCase } from '../application/catalog/use-cases/list-categories.use-case';
import { SearchBooksUseCase } from '../application/catalog/use-cases/search-books.use-case';
import { UpdateBookUseCase } from '../application/catalog/use-cases/update-book.use-case';
import { BookRepository } from '../domain/catalog';
import { SqliteCatalogReadStore } from '../infrastructure/persistence/sqlite/read-stores/sqlite-catalog.read-store';
import { SqliteBookRepository } from '../infrastructure/persistence/sqlite/repositories/sqlite-book.repository';
import { AdminBooksController } from '../presentation/catalog/admin-books.controller';
import { BooksController } from '../presentation/catalog/books.controller';
import { CatalogService } from '../presentation/catalog/catalog.service';
import { UnitOfWork } from '../shared/application';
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
      ) => new CreateBookUseCase(bookRepository, unitOfWork, clock, idGenerator),
      inject: [BookRepository, UnitOfWork, DateTimeProvider, IdGenerator],
    },
    {
      provide: UpdateBookUseCase,
      useFactory: (
        bookRepository: BookRepository,
        unitOfWork: UnitOfWork,
        clock: DateTimeProvider,
      ) => new UpdateBookUseCase(bookRepository, unitOfWork, clock),
      inject: [BookRepository, UnitOfWork, DateTimeProvider],
    },
    {
      provide: DeleteBookUseCase,
      useFactory: (bookRepository: BookRepository, unitOfWork: UnitOfWork) =>
        new DeleteBookUseCase(bookRepository, unitOfWork),
      inject: [BookRepository, UnitOfWork],
    },
    {
      provide: BrowseBooksByCategoryUseCase,
      useFactory: (catalogReadStore: CatalogReadStore) =>
        new BrowseBooksByCategoryUseCase(catalogReadStore),
      inject: [CatalogReadStore],
    },
    {
      provide: SearchBooksUseCase,
      useFactory: (catalogReadStore: CatalogReadStore) =>
        new SearchBooksUseCase(catalogReadStore),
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

/**
 * Layer: Presentation (Catalog - NestJS Module Facade)
 */

import { Injectable } from '@nestjs/common';
import {
  BookDto,
  BrowseBooksQueryInput,
  CategorySummaryDto,
  CreateBookInput,
  PaginatedBooksDto,
  UpdateBookInput,
} from '../../application/catalog/dtos/catalog.dtos';
import { BrowseOrSearchBooksUseCase } from '../../application/catalog/use-cases/browse-or-search-books.use-case';
import { CreateBookUseCase } from '../../application/catalog/use-cases/create-book.use-case';
import { DeleteBookUseCase } from '../../application/catalog/use-cases/delete-book.use-case';
import { GetBookByIdUseCase } from '../../application/catalog/use-cases/get-book-by-id.use-case';
import { ListCategoriesUseCase } from '../../application/catalog/use-cases/list-categories.use-case';
import { UpdateBookUseCase } from '../../application/catalog/use-cases/update-book.use-case';
import { Result } from '../../shared/kernel';

@Injectable()
export class CatalogService {
  public constructor(
    private readonly createBookUseCase: CreateBookUseCase,
    private readonly updateBookUseCase: UpdateBookUseCase,
    private readonly deleteBookUseCase: DeleteBookUseCase,
    private readonly browseOrSearchBooksUseCase: BrowseOrSearchBooksUseCase,
    private readonly listCategoriesUseCase: ListCategoriesUseCase,
    private readonly getBookByIdUseCase: GetBookByIdUseCase,
  ) {}

  public createBook(input: CreateBookInput): Promise<Result<BookDto>> {
    return this.createBookUseCase.execute(input);
  }

  public updateBook(input: UpdateBookInput): Promise<Result<BookDto>> {
    return this.updateBookUseCase.execute(input);
  }

  public deleteBook(bookId: string): Promise<Result<void>> {
    return this.deleteBookUseCase.execute(bookId);
  }

  public browseOrSearchBooks(query: BrowseBooksQueryInput): Promise<Result<PaginatedBooksDto>> {
    return this.browseOrSearchBooksUseCase.execute(query);
  }

  public listCategories(): Promise<Result<ReadonlyArray<CategorySummaryDto>>> {
    return this.listCategoriesUseCase.execute();
  }

  public getBookById(bookId: string): Promise<Result<BookDto>> {
    return this.getBookByIdUseCase.execute(bookId);
  }
}

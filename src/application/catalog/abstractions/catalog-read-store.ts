/**
 * Layer: Application (Catalog)
 */

import {
  BookDto,
  BrowseBooksByCategoryInput,
  CategorySummaryDto,
  PaginatedBooksDto,
  SearchBooksInput,
} from '../dtos/catalog.dtos';

export abstract class CatalogReadStore {
  public abstract browseByCategory(query: BrowseBooksByCategoryInput): Promise<PaginatedBooksDto>;
  public abstract searchBooks(query: SearchBooksInput): Promise<PaginatedBooksDto>;
  public abstract findById(bookId: string): Promise<BookDto | null>;
  public abstract listCategories(): Promise<ReadonlyArray<CategorySummaryDto>>;
}

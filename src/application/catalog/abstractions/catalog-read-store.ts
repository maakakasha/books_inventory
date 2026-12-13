/**
 * Layer: Application (Catalog)
 */

import {
  BookDto,
  BrowseBooksQueryInput,
  CategorySummaryDto,
  PaginatedBooksDto,
} from '../dtos/catalog.dtos';

export abstract class CatalogReadStore {
  public abstract findBooks(query: BrowseBooksQueryInput): Promise<PaginatedBooksDto>;
  public abstract findById(bookId: string): Promise<BookDto | null>;
  public abstract listCategories(): Promise<ReadonlyArray<CategorySummaryDto>>;
}

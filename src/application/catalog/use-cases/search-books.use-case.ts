/**
 * Layer: Application (Catalog)
 */

import { Result } from '../../../shared/kernel';
import { CatalogReadStore } from '../abstractions/catalog-read-store';
import { PaginatedBooksDto, SearchBooksInput } from '../dtos/catalog.dtos';

/**
 * Functional Requirement — Search: "Users can search for books by author or book title."
 */
export class SearchBooksUseCase {
  public constructor(private readonly catalogReadStore: CatalogReadStore) {}

  public async execute(input: SearchBooksInput): Promise<Result<PaginatedBooksDto>> {
    const page = input.page && input.page > 0 ? Math.floor(input.page) : 1;
    const limit =
      input.limit && input.limit > 0 ? Math.min(Math.floor(input.limit), 100) : 20;

    const result = await this.catalogReadStore.searchBooks({
      search: input.search?.trim() || undefined,
      title: input.title?.trim() || undefined,
      author: input.author?.trim() || undefined,
      page,
      limit,
    });

    return Result.ok(result);
  }
}

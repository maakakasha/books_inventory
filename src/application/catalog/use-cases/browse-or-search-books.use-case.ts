/**
 * Layer: Application (Catalog)
 */

import { Result } from '../../../shared/kernel';
import { CatalogReadStore } from '../abstractions/catalog-read-store';
import { BrowseBooksQueryInput, PaginatedBooksDto } from '../dtos/catalog.dtos';

export class BrowseOrSearchBooksUseCase {
  public constructor(private readonly catalogReadStore: CatalogReadStore) {}

  public async execute(query: BrowseBooksQueryInput): Promise<Result<PaginatedBooksDto>> {
    const page = query.page && query.page > 0 ? Math.floor(query.page) : 1;
    const limit =
      query.limit && query.limit > 0 ? Math.min(Math.floor(query.limit), 100) : 20;

    const result = await this.catalogReadStore.findBooks({
      category: query.category?.trim() || undefined,
      search: query.search?.trim() || undefined,
      title: query.title?.trim() || undefined,
      author: query.author?.trim() || undefined,
      page,
      limit,
    });

    return Result.ok(result);
  }
}

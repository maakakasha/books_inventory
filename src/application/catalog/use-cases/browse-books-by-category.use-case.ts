/**
 * Layer: Application (Catalog)
 */

import { Result } from '../../../shared/kernel';
import { CatalogReadStore } from '../abstractions/catalog-read-store';
import { BrowseBooksByCategoryInput, PaginatedBooksDto } from '../dtos/catalog.dtos';

/**
 * Functional Requirement — Browse by Category: "Users can browse books organized by category (such as science fiction or literature)."
 */
export class BrowseBooksByCategoryUseCase {
  public constructor(private readonly catalogReadStore: CatalogReadStore) {}

  public async execute(input: BrowseBooksByCategoryInput): Promise<Result<PaginatedBooksDto>> {
    const page = input.page && input.page > 0 ? Math.floor(input.page) : 1;
    const limit =
      input.limit && input.limit > 0 ? Math.min(Math.floor(input.limit), 100) : 20;

    const result = await this.catalogReadStore.browseByCategory({
      category: input.category?.trim() || undefined,
      page,
      limit,
    });

    return Result.ok(result);
  }
}

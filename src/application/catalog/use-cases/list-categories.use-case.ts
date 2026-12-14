/**
 * Layer: Application (Catalog)
 */

import { Result } from '../../../shared/kernel';
import { CatalogReadStore } from '../abstractions/catalog-read-store';
import { CategorySummaryDto } from '../dtos/catalog.dtos';

/**
 * Functional Requirement — Browse by Category: "Users can browse books organized by category (such as science fiction or literature)."
 */
export class ListCategoriesUseCase {
  public constructor(private readonly catalogReadStore: CatalogReadStore) {}

  public async execute(): Promise<Result<ReadonlyArray<CategorySummaryDto>>> {
    const categories = await this.catalogReadStore.listCategories();
    return Result.ok(categories);
  }
}

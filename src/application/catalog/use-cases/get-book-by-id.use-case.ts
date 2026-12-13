/**
 * Layer: Application (Catalog)
 */

import { BookErrors } from '../../../domain/catalog';
import { Result } from '../../../shared/kernel';
import { CatalogReadStore } from '../abstractions/catalog-read-store';
import { BookDto } from '../dtos/catalog.dtos';

export class GetBookByIdUseCase {
  public constructor(private readonly catalogReadStore: CatalogReadStore) {}

  public async execute(bookId: string): Promise<Result<BookDto>> {
    const book = await this.catalogReadStore.findById(bookId);
    if (!book) {
      return Result.fail(BookErrors.NotFound);
    }
    return Result.ok(book);
  }
}

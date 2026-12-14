/**
 * Layer: Application (Catalog)
 */

import { BookErrors, BookRepository } from '../../../domain/catalog';
import { UnitOfWork } from '../../../shared/application';
import { BookId, Result } from '../../../shared/kernel';

/**
 * Functional Requirement — Admin Catalog Management: "An admin can add, update, or delete books."
 */
export class DeleteBookUseCase {
  public constructor(
    private readonly bookRepository: BookRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  public async execute(rawBookId: string): Promise<Result<void>> {
    const bookIdResult = BookId.create(rawBookId);
    if (bookIdResult.isFailure) return Result.fail(bookIdResult.error);

    const book = await this.bookRepository.findById(bookIdResult.value);
    if (!book) {
      return Result.fail(BookErrors.NotFound);
    }

    await this.bookRepository.delete(book.id);
    await this.unitOfWork.saveChangesAsync();

    return Result.ok(undefined);
  }
}

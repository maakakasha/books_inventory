/**
 * Layer: Application (Catalog)
 */

import { BookErrors, BookRepository } from '../../../domain/catalog';
import { DomainEventPublisher, UnitOfWork } from '../../../shared/application';
import { BookId, DateTimeProvider, IdGenerator, Result } from '../../../shared/kernel';

export class DeleteBookUseCase {
  public constructor(
    private readonly bookRepository: BookRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  public async execute(rawBookId: string): Promise<Result<void>> {
    const bookIdResult = BookId.create(rawBookId);
    if (bookIdResult.isFailure) return Result.fail(bookIdResult.error);

    const book = await this.bookRepository.findById(bookIdResult.value);
    if (!book) {
      return Result.fail(BookErrors.NotFound);
    }

    book.markDeleted(this.clock.utcNow(), this.idGenerator.generate());
    await this.bookRepository.delete(book.id);
    await this.unitOfWork.saveChangesAsync();

    const events = book.domainEvents;
    book.clearDomainEvents();
    await this.eventPublisher.publishAsync(events);

    return Result.ok(undefined);
  }
}

/**
 * Layer: Application (Catalog)
 */

import {
  AuthorName,
  BookErrors,
  BookRepository,
  BookTitle,
  CategoryName,
  Isbn,
  StockQuantity,
} from '../../../domain/catalog';
import { DomainEventPublisher, UnitOfWork } from '../../../shared/application';
import { BookId, DateTimeProvider, IdGenerator, Money, Result } from '../../../shared/kernel';
import { BookDto, UpdateBookInput } from '../dtos/catalog.dtos';
import { toBookDto } from '../mappers/book.mapper';

export class UpdateBookUseCase {
  public constructor(
    private readonly bookRepository: BookRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  public async execute(input: UpdateBookInput): Promise<Result<BookDto>> {
    const bookIdResult = BookId.create(input.bookId);
    if (bookIdResult.isFailure) return Result.fail(bookIdResult.error);

    const book = await this.bookRepository.findById(bookIdResult.value);
    if (!book) {
      return Result.fail(BookErrors.NotFound);
    }

    let title: BookTitle | undefined;
    if (input.title !== undefined) {
      const r = BookTitle.create(input.title);
      if (r.isFailure) return Result.fail(r.error);
      title = r.value;
    }

    let author: AuthorName | undefined;
    if (input.author !== undefined) {
      const r = AuthorName.create(input.author);
      if (r.isFailure) return Result.fail(r.error);
      author = r.value;
    }

    let category: CategoryName | undefined;
    if (input.category !== undefined) {
      const r = CategoryName.create(input.category);
      if (r.isFailure) return Result.fail(r.error);
      category = r.value;
    }

    let price: Money | undefined;
    if (input.price !== undefined) {
      const r = Money.fromMajorUnits(input.price, input.currency ?? book.price.currency);
      if (r.isFailure) return Result.fail(r.error);
      price = r.value;
    }

    let stock: StockQuantity | undefined;
    if (input.stock !== undefined) {
      const r = StockQuantity.create(input.stock);
      if (r.isFailure) return Result.fail(r.error);
      stock = r.value;
    }

    let isbn: Isbn | null | undefined;
    if (input.isbn !== undefined) {
      if (input.isbn === null || input.isbn.trim().length === 0) {
        isbn = null;
      } else {
        const r = Isbn.create(input.isbn);
        if (r.isFailure) return Result.fail(r.error);

        // Deliberate Application-layer logic leak (Purity + Performance):
        // Verify ISBN uniqueness across catalog via repository so Book remains pure and synchronous.
        const existingWithIsbn = await this.bookRepository.findByIsbn(r.value);
        if (existingWithIsbn && !existingWithIsbn.id.equals(book.id)) {
          return Result.fail(BookErrors.DuplicateIsbn);
        }
        isbn = r.value;
      }
    }

    const updateResult = book.updateDetails({
      title,
      author,
      category,
      price,
      stock,
      isbn,
      description: input.description,
      nowUtc: this.clock.utcNow(),
      eventId: this.idGenerator.generate(),
    });

    if (updateResult.isFailure) {
      return Result.fail(updateResult.error);
    }

    await this.bookRepository.save(book);
    await this.unitOfWork.saveChangesAsync();

    const events = book.domainEvents;
    book.clearDomainEvents();
    await this.eventPublisher.publishAsync(events);

    return Result.ok(toBookDto(book));
  }
}

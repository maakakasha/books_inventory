/**
 * Layer: Application (Catalog)
 */

import {
  AuthorName,
  Book,
  BookErrors,
  BookRepository,
  BookTitle,
  CategoryName,
  Isbn,
  StockQuantity,
} from '../../../domain/catalog';
import { UnitOfWork } from '../../../shared/application';
import { BookId, DateTimeProvider, IdGenerator, Money, Result } from '../../../shared/kernel';
import { BookDto, CreateBookInput } from '../dtos/catalog.dtos';
import { toBookDto } from '../mappers/book.mapper';

/**
 * Functional Requirement — Admin Catalog Management: "An admin can add, update, or delete books."
 */
export class CreateBookUseCase {
  public constructor(
    private readonly bookRepository: BookRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
  ) {}

  public async execute(input: CreateBookInput): Promise<Result<BookDto>> {
    const titleResult = BookTitle.create(input.title);
    if (titleResult.isFailure) return Result.fail(titleResult.error);

    const authorResult = AuthorName.create(input.author);
    if (authorResult.isFailure) return Result.fail(authorResult.error);

    const categoryResult = CategoryName.create(input.category);
    if (categoryResult.isFailure) return Result.fail(categoryResult.error);

    const priceResult = Money.fromMajorUnits(input.price, input.currency);
    if (priceResult.isFailure) return Result.fail(priceResult.error);

    const stockResult = StockQuantity.create(input.stock);
    if (stockResult.isFailure) return Result.fail(stockResult.error);

    let isbn: Isbn | null = null;
    if (input.isbn !== undefined && input.isbn !== null && input.isbn.trim().length > 0) {
      const isbnResult = Isbn.create(input.isbn);
      if (isbnResult.isFailure) return Result.fail(isbnResult.error);
      isbn = isbnResult.value;

      // Deliberate Application-layer logic leak (Purity + Performance):
      // Verify ISBN uniqueness via repository so Book remains pure and synchronous.
      const existing = await this.bookRepository.findByIsbn(isbn);
      if (existing) {
        return Result.fail(BookErrors.DuplicateIsbn);
      }
    }

    const nowUtc = this.clock.utcNow();
    const bookResult = Book.create({
      id: BookId.fromTrusted(this.idGenerator.generate()),
      title: titleResult.value,
      author: authorResult.value,
      category: categoryResult.value,
      price: priceResult.value,
      stock: stockResult.value,
      isbn,
      description: input.description ?? '',
      nowUtc,
    });

    if (bookResult.isFailure) {
      return Result.fail(bookResult.error);
    }

    const book = bookResult.value;
    await this.bookRepository.save(book);
    await this.unitOfWork.saveChangesAsync();

    return Result.ok(toBookDto(book));
  }
}

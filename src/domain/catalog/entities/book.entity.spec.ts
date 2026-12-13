/**
 * Layer: Domain Unit Tests (Catalog)
 */

import { BookId, Money } from '../../../shared/kernel';
import { Book } from './book.entity';
import { BookErrors } from '../errors/book.errors';
import { AuthorName } from '../value-objects/author-name.value-object';
import { BookTitle } from '../value-objects/book-title.value-object';
import { CategoryName } from '../value-objects/category-name.value-object';
import { Isbn } from '../value-objects/isbn.value-object';
import { StockQuantity } from '../value-objects/stock-quantity.value-object';

describe('Book Entity (Domain)', () => {
  const nowUtc = new Date('2026-01-01T00:00:00.000Z');

  it('creates a valid book and raises BookCreatedDomainEvent', () => {
    const result = Book.create({
      id: BookId.fromTrusted('book-1'),
      title: BookTitle.create('Dune').value,
      author: AuthorName.create('Frank Herbert').value,
      category: CategoryName.create('Science Fiction').value,
      price: Money.fromMajorUnits(18.99).value,
      stock: StockQuantity.create(10).value,
      isbn: Isbn.create('978-0-441-01359-3').value,
      description: 'Classic sci-fi',
      nowUtc,
      eventId: 'evt-1',
    });

    expect(result.isSuccess).toBe(true);
    expect(result.value.category.slug).toBe('science-fiction');
    expect(result.value.isbn?.value).toBe('9780441013593');
    expect(result.value.domainEvents).toHaveLength(1);
    expect(result.value.domainEvents[0].eventName).toBe('BookCreatedDomainEvent');
  });

  it('rejects a zero-priced book', () => {
    const result = Book.create({
      id: BookId.fromTrusted('book-1'),
      title: BookTitle.create('Free Book').value,
      author: AuthorName.create('Someone').value,
      category: CategoryName.create('Literature').value,
      price: Money.zero(),
      stock: StockQuantity.create(5).value,
      isbn: null,
      description: '',
      nowUtc,
      eventId: 'evt-1',
    });

    expect(result.isFailure).toBe(true);
    expect(result.error.code).toBe(BookErrors.InvalidPrice.code);
  });

  it('updates selected fields via registry without mutating existing value objects', () => {
    const originalTitle = BookTitle.create('Dune').value;
    const book = Book.create({
      id: BookId.fromTrusted('book-1'),
      title: originalTitle,
      author: AuthorName.create('Frank Herbert').value,
      category: CategoryName.create('Science Fiction').value,
      price: Money.fromMajorUnits(18.99).value,
      stock: StockQuantity.create(10).value,
      isbn: null,
      description: 'Original',
      nowUtc,
      eventId: 'evt-1',
    }).value;
    book.clearDomainEvents();

    const laterUtc = new Date('2026-01-02T00:00:00.000Z');
    const result = book.updateDetails({
      title: BookTitle.create('Dune Messiah').value,
      price: Money.fromMajorUnits(21.5).value,
      description: '  Updated description  ',
      nowUtc: laterUtc,
      eventId: 'evt-2',
    });

    expect(result.isSuccess).toBe(true);
    expect(originalTitle.value).toBe('Dune');
    expect(book.title.value).toBe('Dune Messiah');
    expect(book.price.amount).toBe(21.5);
    expect(book.description).toBe('Updated description');
    expect(book.author.value).toBe('Frank Herbert');
    expect(book.domainEvents).toHaveLength(1);
    expect(book.domainEvents[0].eventName).toBe('BookUpdatedDomainEvent');
  });

  it('does not partially mutate fields when updateDetails fails validation', () => {
    const book = Book.create({
      id: BookId.fromTrusted('book-1'),
      title: BookTitle.create('Dune').value,
      author: AuthorName.create('Frank Herbert').value,
      category: CategoryName.create('Science Fiction').value,
      price: Money.fromMajorUnits(18.99).value,
      stock: StockQuantity.create(10).value,
      isbn: null,
      description: 'Original',
      nowUtc,
      eventId: 'evt-1',
    }).value;

    const result = book.updateDetails({
      title: BookTitle.create('Should Not Apply').value,
      price: Money.zero(),
      nowUtc,
      eventId: 'evt-2',
    });

    expect(result.isFailure).toBe(true);
    expect(result.error.code).toBe(BookErrors.InvalidPrice.code);
    expect(book.title.value).toBe('Dune');
    expect(book.price.amount).toBe(18.99);
  });

  it('rejects deducting more stock than available', () => {
    const book = Book.create({
      id: BookId.fromTrusted('book-1'),
      title: BookTitle.create('Dune').value,
      author: AuthorName.create('Frank Herbert').value,
      category: CategoryName.create('Science Fiction').value,
      price: Money.fromMajorUnits(18.99).value,
      stock: StockQuantity.create(2).value,
      isbn: null,
      description: '',
      nowUtc,
      eventId: 'evt-1',
    }).value;

    const deduct = book.deductStock(3, nowUtc);
    expect(deduct.isFailure).toBe(true);
    expect(deduct.error.code).toBe('Book.InsufficientStock');
    expect(book.stock.value).toBe(2);
  });
});

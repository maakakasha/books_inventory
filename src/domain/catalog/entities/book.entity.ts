/**
 * Layer: Domain (Catalog)
 */

import { BookId, Entity, Money, Result } from '../../../shared/kernel';
import { BookErrors } from '../errors/book.errors';
import {
  BookCreatedDomainEvent,
  BookDeletedDomainEvent,
  BookUpdatedDomainEvent,
} from '../events/book.domain-events';
import { AuthorName } from '../value-objects/author-name.value-object';
import { BookTitle } from '../value-objects/book-title.value-object';
import { CategoryName } from '../value-objects/category-name.value-object';
import { Isbn } from '../value-objects/isbn.value-object';
import { StockQuantity } from '../value-objects/stock-quantity.value-object';

export interface ReconstituteBookProps {
  readonly id: BookId;
  readonly title: BookTitle;
  readonly author: AuthorName;
  readonly category: CategoryName;
  readonly price: Money;
  readonly stock: StockQuantity;
  readonly isbn: Isbn | null;
  readonly description: string;
  readonly createdAtUtc: Date;
  readonly updatedAtUtc: Date;
}

export interface UpdateBookParams {
  readonly title?: BookTitle;
  readonly author?: AuthorName;
  readonly category?: CategoryName;
  readonly price?: Money;
  readonly stock?: StockQuantity;
  readonly isbn?: Isbn | null;
  readonly description?: string;
  readonly nowUtc: Date;
  readonly eventId: string;
}

type UpdatableBookFields = Pick<
  UpdateBookParams,
  'title' | 'author' | 'category' | 'price' | 'stock' | 'isbn' | 'description'
>;

type UpdatableBookField = keyof UpdatableBookFields;
type UpdatableBookFieldValue<K extends UpdatableBookField> = Exclude<
  UpdatableBookFields[K],
  undefined
>;

interface BookFieldUpdater<K extends UpdatableBookField> {
  readonly validate?: (value: UpdatableBookFieldValue<K>) => Result<void>;
  readonly apply: (book: Book, value: UpdatableBookFieldValue<K>) => void;
}

type BookFieldUpdaterRegistry = {
  readonly [K in UpdatableBookField]: BookFieldUpdater<K>;
};

export class Book extends Entity<BookId> {
  private static readonly fieldUpdaters: BookFieldUpdaterRegistry = {
    title: {
      apply: (book, value) => {
        book._title = value;
      },
    },
    author: {
      apply: (book, value) => {
        book._author = value;
      },
    },
    category: {
      apply: (book, value) => {
        book._category = value;
      },
    },
    price: {
      validate: (value) =>
        value.amountCents <= 0 ? Result.fail(BookErrors.InvalidPrice) : Result.ok(undefined),
      apply: (book, value) => {
        book._price = value;
      },
    },
    stock: {
      apply: (book, value) => {
        book._stock = value;
      },
    },
    isbn: {
      apply: (book, value) => {
        book._isbn = value;
      },
    },
    description: {
      validate: (value) =>
        value.trim().length > 2000
          ? Result.fail(BookErrors.InvalidDescription)
          : Result.ok(undefined),
      apply: (book, value) => {
        book._description = value.trim();
      },
    },
  };

  private _title: BookTitle;
  private _author: AuthorName;
  private _category: CategoryName;
  private _price: Money;
  private _stock: StockQuantity;
  private _isbn: Isbn | null;
  private _description: string;
  private readonly _createdAtUtc: Date;
  private _updatedAtUtc: Date;

  private constructor(props: ReconstituteBookProps) {
    super(props.id);
    this._title = props.title;
    this._author = props.author;
    this._category = props.category;
    this._price = props.price;
    this._stock = props.stock;
    this._isbn = props.isbn;
    this._description = props.description;
    this._createdAtUtc = props.createdAtUtc;
    this._updatedAtUtc = props.updatedAtUtc;
  }

  public get title(): BookTitle {
    return this._title;
  }

  public get author(): AuthorName {
    return this._author;
  }

  public get category(): CategoryName {
    return this._category;
  }

  public get price(): Money {
    return this._price;
  }

  public get stock(): StockQuantity {
    return this._stock;
  }

  public get isbn(): Isbn | null {
    return this._isbn;
  }

  public get description(): string {
    return this._description;
  }

  public get createdAtUtc(): Date {
    return this._createdAtUtc;
  }

  public get updatedAtUtc(): Date {
    return this._updatedAtUtc;
  }

  /** Functional Requirement — Admin Catalog Management: "An admin can add, update, or delete books." */
  public static create(params: {
    id: BookId;
    title: BookTitle;
    author: AuthorName;
    category: CategoryName;
    price: Money;
    stock: StockQuantity;
    isbn: Isbn | null;
    description: string;
    nowUtc: Date;
    eventId: string;
  }): Result<Book> {
    if (params.price.amountCents <= 0) {
      return Result.fail(BookErrors.InvalidPrice);
    }

    const trimmedDescription = params.description.trim();
    if (trimmedDescription.length > 2000) {
      return Result.fail(BookErrors.InvalidDescription);
    }

    const book = new Book({
      id: params.id,
      title: params.title,
      author: params.author,
      category: params.category,
      price: params.price,
      stock: params.stock,
      isbn: params.isbn,
      description: trimmedDescription,
      createdAtUtc: params.nowUtc,
      updatedAtUtc: params.nowUtc,
    });

    book.raiseDomainEvent(
      new BookCreatedDomainEvent(
        params.eventId,
        params.nowUtc,
        book.id.value,
        book.title.value,
        book.category.value,
      ),
    );

    return Result.ok(book);
  }

  public static reconstitute(props: ReconstituteBookProps): Book {
    return new Book(props);
  }

  private validateFieldUpdate<K extends UpdatableBookField>(
    field: K,
    params: UpdateBookParams,
  ): Result<void> {
    const value = params[field];
    if (value === undefined) {
      return Result.ok(undefined);
    }
    const updater = Book.fieldUpdaters[field];
    return updater.validate
      ? updater.validate(value as UpdatableBookFieldValue<K>)
      : Result.ok(undefined);
  }

  private applyFieldUpdate<K extends UpdatableBookField>(
    field: K,
    params: UpdateBookParams,
  ): void {
    const value = params[field];
    if (value === undefined) {
      return;
    }
    Book.fieldUpdaters[field].apply(this, value as UpdatableBookFieldValue<K>);
  }

  // --- Business Behavior ---

  /** Functional Requirement — Admin Catalog Management: "An admin can add, update, or delete books." */
  public updateDetails(params: UpdateBookParams): Result<void> {
    const fields = Object.keys(Book.fieldUpdaters) as UpdatableBookField[];

    for (const field of fields) {
      const validation = this.validateFieldUpdate(field, params);
      if (validation.isFailure) {
        return validation;
      }
    }

    for (const field of fields) {
      this.applyFieldUpdate(field, params);
    }

    this._updatedAtUtc = params.nowUtc;

    this.raiseDomainEvent(
      new BookUpdatedDomainEvent(params.eventId, params.nowUtc, this.id.value, this._title.value),
    );

    return Result.ok(undefined);
  }

  /** Catalog inventory operation: deduct available stock copies. */
  public deductStock(quantity: number, nowUtc: Date): Result<void> {
    const deducted = this._stock.deduct(quantity, this._title.value);
    if (deducted.isFailure) {
      return Result.fail(deducted.error);
    }
    this._stock = deducted.value;
    this._updatedAtUtc = nowUtc;
    return Result.ok(undefined);
  }

  /** Catalog inventory operation: return stock copies to inventory. */
  public restock(quantity: number, nowUtc: Date): Result<void> {
    const restocked = this._stock.restock(quantity);
    if (restocked.isFailure) {
      return Result.fail(restocked.error);
    }
    this._stock = restocked.value;
    this._updatedAtUtc = nowUtc;
    return Result.ok(undefined);
  }

  /** Functional Requirement — Admin Catalog Management: "An admin can add, update, or delete books." */
  public markDeleted(nowUtc: Date, eventId: string): void {
    this.raiseDomainEvent(new BookDeletedDomainEvent(eventId, nowUtc, this.id.value));
  }
}

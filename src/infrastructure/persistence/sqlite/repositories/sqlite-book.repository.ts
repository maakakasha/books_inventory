/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import {
  AuthorName,
  Book,
  BookRepository,
  BookTitle,
  CategoryName,
  Isbn,
  StockQuantity,
} from '../../../../domain/catalog';
import { BookId, Money } from '../../../../shared/kernel';
import { SqliteDatabaseService } from '../sqlite-database.service';
import { SqliteUnitOfWork } from '../sqlite-unit-of-work';

interface BookRow {
  id: string;
  title: string;
  author: string;
  category: string;
  category_slug: string;
  price_cents: number;
  currency: string;
  stock: number;
  isbn: string | null;
  description: string;
  created_at_utc: string;
  updated_at_utc: string;
}

@Injectable()
export class SqliteBookRepository extends BookRepository {
  public constructor(
    private readonly database: SqliteDatabaseService,
    private readonly unitOfWork: SqliteUnitOfWork,
  ) {
    super();
  }

  public async findById(id: BookId): Promise<Book | null> {
    const row = this.database.connection
      .prepare('SELECT * FROM books WHERE id = ?')
      .get(id.value) as BookRow | undefined;
    return row ? this.toDomain(row) : null;
  }

  public async findByIds(ids: ReadonlyArray<BookId>): Promise<ReadonlyArray<Book>> {
    if (ids.length === 0) {
      return [];
    }
    const placeholders = ids.map(() => '?').join(', ');
    const rows = this.database.connection
      .prepare(`SELECT * FROM books WHERE id IN (${placeholders})`)
      .all(...ids.map((id) => id.value)) as unknown as BookRow[];
    return rows.map((row) => this.toDomain(row));
  }

  public async findByIsbn(isbn: Isbn): Promise<Book | null> {
    const row = this.database.connection
      .prepare('SELECT * FROM books WHERE isbn = ?')
      .get(isbn.value) as BookRow | undefined;
    return row ? this.toDomain(row) : null;
  }

  public async save(book: Book): Promise<void> {
    this.unitOfWork.enqueue((db) => {
      db.prepare(
        `INSERT INTO books (
           id, title, author, category, category_slug,
           price_cents, currency, stock, isbn, description,
           created_at_utc, updated_at_utc
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           author = excluded.author,
           category = excluded.category,
           category_slug = excluded.category_slug,
           price_cents = excluded.price_cents,
           currency = excluded.currency,
           stock = excluded.stock,
           isbn = excluded.isbn,
           description = excluded.description,
           updated_at_utc = excluded.updated_at_utc`,
      ).run(
        book.id.value,
        book.title.value,
        book.author.value,
        book.category.value,
        book.category.slug,
        book.price.amountCents,
        book.price.currency,
        book.stock.value,
        book.isbn ? book.isbn.value : null,
        book.description,
        book.createdAtUtc.toISOString(),
        book.updatedAtUtc.toISOString(),
      );
    });
  }

  public async delete(id: BookId): Promise<void> {
    this.unitOfWork.enqueue((db) => {
      db.prepare('DELETE FROM books WHERE id = ?').run(id.value);
    });
  }

  private toDomain(row: BookRow): Book {
    const price = Money.fromCents(row.price_cents, row.currency).value;
    return Book.reconstitute({
      id: BookId.fromTrusted(row.id),
      title: BookTitle.fromTrusted(row.title),
      author: AuthorName.fromTrusted(row.author),
      category: CategoryName.fromTrusted(row.category),
      price,
      stock: StockQuantity.fromTrusted(row.stock),
      isbn: row.isbn ? Isbn.fromTrusted(row.isbn) : null,
      description: row.description,
      createdAtUtc: new Date(row.created_at_utc),
      updatedAtUtc: new Date(row.updated_at_utc),
    });
  }
}

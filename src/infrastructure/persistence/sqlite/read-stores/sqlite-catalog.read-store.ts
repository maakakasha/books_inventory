/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import { CatalogReadStore } from '../../../../application/catalog/abstractions/catalog-read-store';
import {
  BookDto,
  BrowseBooksByCategoryInput,
  CategorySummaryDto,
  PaginatedBooksDto,
  SearchBooksInput,
} from '../../../../application/catalog/dtos/catalog.dtos';
import { CategoryName } from '../../../../domain/catalog';
import { SqliteDatabaseService } from '../sqlite-database.service';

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

interface CategoryRow {
  category: string;
  category_slug: string;
  book_count: number;
}

@Injectable()
export class SqliteCatalogReadStore extends CatalogReadStore {
  public constructor(private readonly database: SqliteDatabaseService) {
    super();
  }

  public async browseByCategory(query: BrowseBooksByCategoryInput): Promise<PaginatedBooksDto> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (query.category) {
      const slug = CategoryName.toSlug(query.category);
      conditions.push('(category_slug = ? OR LOWER(category) = LOWER(?))');
      params.push(slug, query.category);
    }

    return this.executePaginatedQuery(conditions, params, query.page ?? 1, query.limit ?? 20);
  }

  public async searchBooks(query: SearchBooksInput): Promise<PaginatedBooksDto> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (query.search) {
      const pattern = `%${query.search}%`;
      conditions.push('(title LIKE ? COLLATE NOCASE OR author LIKE ? COLLATE NOCASE)');
      params.push(pattern, pattern);
    }

    if (query.title) {
      conditions.push('title LIKE ? COLLATE NOCASE');
      params.push(`%${query.title}%`);
    }

    if (query.author) {
      conditions.push('author LIKE ? COLLATE NOCASE');
      params.push(`%${query.author}%`);
    }

    return this.executePaginatedQuery(conditions, params, query.page ?? 1, query.limit ?? 20);
  }

  public async findById(bookId: string): Promise<BookDto | null> {
    const row = this.database.connection
      .prepare('SELECT * FROM books WHERE id = ?')
      .get(bookId) as BookRow | undefined;

    return row ? this.toDto(row) : null;
  }

  public async listCategories(): Promise<ReadonlyArray<CategorySummaryDto>> {
    const rows = this.database.connection
      .prepare(
        `SELECT MIN(category) as category, category_slug, COUNT(*) as book_count
         FROM books
         GROUP BY category_slug
         ORDER BY category COLLATE NOCASE ASC`,
      )
      .all() as unknown as CategoryRow[];

    return rows.map((row) => ({
      category: row.category,
      slug: row.category_slug,
      bookCount: row.book_count,
    }));
  }

  private executePaginatedQuery(
    conditions: ReadonlyArray<string>,
    params: ReadonlyArray<string | number>,
    page: number,
    limit: number,
  ): PaginatedBooksDto {
    const offset = (page - 1) * limit;
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = this.database.connection
      .prepare(`SELECT COUNT(*) as total FROM books ${whereClause}`)
      .get(...params) as { total: number };

    const rows = this.database.connection
      .prepare(
        `SELECT * FROM books ${whereClause}
         ORDER BY title COLLATE NOCASE ASC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, limit, offset) as unknown as BookRow[];

    return {
      items: rows.map((row) => this.toDto(row)),
      total: countRow.total,
      page,
      limit,
    };
  }

  private toDto(row: BookRow): BookDto {
    return {
      id: row.id,
      title: row.title,
      author: row.author,
      category: row.category,
      categorySlug: row.category_slug,
      price: Number((row.price_cents / 100).toFixed(2)),
      priceCents: row.price_cents,
      currency: row.currency,
      stock: row.stock,
      isbn: row.isbn,
      description: row.description,
      createdAtUtc: row.created_at_utc,
      updatedAtUtc: row.updated_at_utc,
    };
  }
}

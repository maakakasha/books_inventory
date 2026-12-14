/**
 * Layer: Application (Catalog)
 */

export interface CreateBookInput {
  readonly title: string;
  readonly author: string;
  readonly category: string;
  readonly price: number;
  readonly currency?: string;
  readonly stock: number;
  readonly isbn?: string | null;
  readonly description?: string;
}

export interface UpdateBookInput {
  readonly bookId: string;
  readonly title?: string;
  readonly author?: string;
  readonly category?: string;
  readonly price?: number;
  readonly currency?: string;
  readonly stock?: number;
  readonly isbn?: string | null;
  readonly description?: string;
}

export interface BrowseBooksByCategoryInput {
  readonly category?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface SearchBooksInput {
  readonly search?: string;
  readonly title?: string;
  readonly author?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface BookDto {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly category: string;
  readonly categorySlug: string;
  readonly price: number;
  readonly priceCents: number;
  readonly currency: string;
  readonly stock: number;
  readonly isbn: string | null;
  readonly description: string;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string;
}

export interface CategorySummaryDto {
  readonly category: string;
  readonly slug: string;
  readonly bookCount: number;
}

export interface PaginatedBooksDto {
  readonly items: ReadonlyArray<BookDto>;
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

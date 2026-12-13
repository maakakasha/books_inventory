/**
 * Layer: Application (Catalog)
 */

import { Book } from '../../../domain/catalog';
import { BookDto } from '../dtos/catalog.dtos';

export function toBookDto(book: Book): BookDto {
  return {
    id: book.id.value,
    title: book.title.value,
    author: book.author.value,
    category: book.category.value,
    categorySlug: book.category.slug,
    price: book.price.amount,
    priceCents: book.price.amountCents,
    currency: book.price.currency,
    stock: book.stock.value,
    isbn: book.isbn ? book.isbn.value : null,
    description: book.description,
    createdAtUtc: book.createdAtUtc.toISOString(),
    updatedAtUtc: book.updatedAtUtc.toISOString(),
  };
}

/**
 * Layer: Domain (Catalog)
 */

export { Book, ReconstituteBookProps, UpdateBookParams } from './entities/book.entity';
export { BookErrors } from './errors/book.errors';
export { BookTitle } from './value-objects/book-title.value-object';
export { AuthorName } from './value-objects/author-name.value-object';
export { CategoryName } from './value-objects/category-name.value-object';
export { Isbn } from './value-objects/isbn.value-object';
export { StockQuantity } from './value-objects/stock-quantity.value-object';
export {
  BookCreatedDomainEvent,
  BookUpdatedDomainEvent,
  BookDeletedDomainEvent,
} from './events/book.domain-events';
export { BookRepository } from './repositories/book.repository';

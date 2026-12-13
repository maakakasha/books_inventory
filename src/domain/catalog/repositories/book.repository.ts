/**
 * Layer: Domain (Catalog)
 */

import { BookId } from '../../../shared/kernel';
import { Book } from '../entities/book.entity';
import { Isbn } from '../value-objects/isbn.value-object';

export abstract class BookRepository {
  public abstract findById(id: BookId): Promise<Book | null>;
  public abstract findByIds(ids: ReadonlyArray<BookId>): Promise<ReadonlyArray<Book>>;
  public abstract findByIsbn(isbn: Isbn): Promise<Book | null>;
  public abstract save(book: Book): Promise<void>;
  public abstract delete(id: BookId): Promise<void>;
}

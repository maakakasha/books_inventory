/**
 * Layer: Domain (Catalog)
 */

import { DomainError } from '../../../shared/kernel';

export class BookErrors {
  public static readonly InvalidTitle = DomainError.validation(
    'Book.InvalidTitle',
    'Book title must be between 1 and 200 characters.',
  );

  public static readonly InvalidAuthor = DomainError.validation(
    'Book.InvalidAuthor',
    'Author name must be between 1 and 150 characters.',
  );

  public static readonly InvalidCategory = DomainError.validation(
    'Book.InvalidCategory',
    'Category name must be between 2 and 80 characters.',
  );

  public static readonly InvalidIsbn = DomainError.validation(
    'Book.InvalidIsbn',
    'ISBN must be a valid ISBN-10 or ISBN-13 identifier.',
  );

  public static readonly InvalidStock = DomainError.validation(
    'Book.InvalidStock',
    'Stock quantity must be a non-negative integer.',
  );

  public static readonly InvalidPrice = DomainError.validation(
    'Book.InvalidPrice',
    'Book price must be greater than zero.',
  );

  public static readonly InvalidDescription = DomainError.validation(
    'Book.InvalidDescription',
    'Book description must not exceed 2000 characters.',
  );

  public static readonly DuplicateIsbn = DomainError.conflict(
    'Book.DuplicateIsbn',
    'A book with this ISBN already exists in the catalog.',
  );

  public static readonly NotFound = DomainError.notFound(
    'Book.NotFound',
    'The requested book was not found.',
  );

  public static readonly InsufficientStock = (
    title: string,
    requested: number,
    available: number,
  ): DomainError =>
    DomainError.businessRule(
      'Book.InsufficientStock',
      `Insufficient stock for "${title}": requested ${requested}, available ${available}.`,
    );

  public static readonly InvalidQuantity = DomainError.validation(
    'Book.InvalidQuantity',
    'Quantity must be a positive integer.',
  );
}

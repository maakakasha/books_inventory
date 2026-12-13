/**
 * Layer: Domain (Catalog)
 */

import { Guard, Result, ValueObject } from '../../../shared/kernel';
import { BookErrors } from '../errors/book.errors';

export class CategoryName extends ValueObject<{ value: string; slug: string }> {
  private constructor(value: string, slug: string) {
    super({ value, slug });
  }

  public get value(): string {
    return this.props.value;
  }

  public get slug(): string {
    return this.props.slug;
  }

  public static create(raw: string): Result<CategoryName> {
    if (Guard.isNullOrEmpty(raw) || !Guard.hasLengthBetween(raw, 2, 80)) {
      return Result.fail(BookErrors.InvalidCategory);
    }
    const trimmed = raw.trim().replace(/\s+/g, ' ');
    const slug = CategoryName.toSlug(trimmed);
    if (slug.length === 0) {
      return Result.fail(BookErrors.InvalidCategory);
    }
    return Result.ok(new CategoryName(trimmed, slug));
  }

  public static fromTrusted(value: string): CategoryName {
    return new CategoryName(value, CategoryName.toSlug(value));
  }

  public static toSlug(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}

/**
 * Layer: Domain (Ordering)
 */

import { BookId, DomainError, Guard, Money, Result, ValueObject } from '../../../shared/kernel';

export interface OrderItemProps extends Record<string, unknown> {
  readonly bookId: string;
  readonly bookTitle: string;
  readonly bookAuthor: string;
  readonly unitPriceCents: number;
  readonly currency: string;
  readonly quantity: number;
  readonly lineTotalCents: number;
}

export class OrderItem extends ValueObject<OrderItemProps> {
  private readonly _bookId: BookId;
  private readonly _unitPrice: Money;
  private readonly _lineTotal: Money;

  private constructor(
    bookId: BookId,
    bookTitle: string,
    bookAuthor: string,
    unitPrice: Money,
    quantity: number,
    lineTotal: Money,
  ) {
    super({
      bookId: bookId.value,
      bookTitle,
      bookAuthor,
      unitPriceCents: unitPrice.amountCents,
      currency: unitPrice.currency,
      quantity,
      lineTotalCents: lineTotal.amountCents,
    });
    this._bookId = bookId;
    this._unitPrice = unitPrice;
    this._lineTotal = lineTotal;
  }

  public get bookId(): BookId {
    return this._bookId;
  }

  public get bookTitle(): string {
    return this.props.bookTitle;
  }

  public get bookAuthor(): string {
    return this.props.bookAuthor;
  }

  public get unitPrice(): Money {
    return this._unitPrice;
  }

  public get quantity(): number {
    return this.props.quantity;
  }

  public get lineTotal(): Money {
    return this._lineTotal;
  }

  public static create(params: {
    bookId: BookId;
    bookTitle: string;
    bookAuthor: string;
    unitPrice: Money;
    quantity: number;
  }): Result<OrderItem> {
    if (!Guard.isPositiveInteger(params.quantity)) {
      return Result.fail(
        DomainError.validation(
          'OrderItem.InvalidQuantity',
          'Order item quantity must be a positive integer.',
        ),
      );
    }

    const lineTotalResult = params.unitPrice.multiply(params.quantity);
    if (lineTotalResult.isFailure) {
      return Result.fail(lineTotalResult.error);
    }

    return Result.ok(
      new OrderItem(
        params.bookId,
        params.bookTitle,
        params.bookAuthor,
        params.unitPrice,
        params.quantity,
        lineTotalResult.value,
      ),
    );
  }
}

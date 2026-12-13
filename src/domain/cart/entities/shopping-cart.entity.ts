/**
 * Layer: Domain (Cart)
 */

import { BookId, Entity, Result, UserId } from '../../../shared/kernel';
import { CartErrors } from '../errors/cart.errors';
import { CartId } from '../value-objects/cart-id.value-object';
import { CartItem } from '../value-objects/cart-item.value-object';
import { CartItemQuantity } from '../value-objects/cart-item-quantity.value-object';

export interface ReconstituteShoppingCartProps {
  readonly id: CartId;
  readonly userId: UserId;
  readonly items: ReadonlyArray<CartItem>;
  readonly updatedAtUtc: Date;
}

export class ShoppingCart extends Entity<CartId> {
  private readonly _userId: UserId;
  private readonly _items: Map<string, CartItem>;
  private _updatedAtUtc: Date;

  private constructor(props: ReconstituteShoppingCartProps) {
    super(props.id);
    this._userId = props.userId;
    this._items = new Map(props.items.map((item) => [item.bookId.value, item]));
    this._updatedAtUtc = props.updatedAtUtc;
  }

  public get userId(): UserId {
    return this._userId;
  }

  public get items(): ReadonlyArray<CartItem> {
    return Array.from(this._items.values());
  }

  public get updatedAtUtc(): Date {
    return this._updatedAtUtc;
  }

  public isEmpty(): boolean {
    return this._items.size === 0;
  }

  public static createForUser(params: {
    id: CartId;
    userId: UserId;
    nowUtc: Date;
  }): ShoppingCart {
    return new ShoppingCart({
      id: params.id,
      userId: params.userId,
      items: [],
      updatedAtUtc: params.nowUtc,
    });
  }

  public static reconstitute(props: ReconstituteShoppingCartProps): ShoppingCart {
    return new ShoppingCart(props);
  }

  // --- Business Behavior ---

  /** Functional Requirement — Shopping Cart: "Users can add books to a shopping cart." */
  public addItem(
    bookId: BookId,
    quantity: CartItemQuantity,
    availableStock: number,
    nowUtc: Date,
  ): Result<void> {
    const existing = this._items.get(bookId.value);
    const nextQtyResult = existing ? existing.quantity.add(quantity) : Result.ok(quantity);
    if (nextQtyResult.isFailure) {
      return Result.fail(nextQtyResult.error);
    }

    const nextQty = nextQtyResult.value;
    if (nextQty.value > availableStock) {
      return Result.fail(CartErrors.ExceedsAvailableStock(nextQty.value, availableStock));
    }

    this._items.set(bookId.value, CartItem.create(bookId, nextQty));
    this._updatedAtUtc = nowUtc;
    return Result.ok(undefined);
  }

  /** Functional Requirement — Shopping Cart: "Users can add books to a shopping cart." */
  public updateItemQuantity(
    bookId: BookId,
    quantity: CartItemQuantity,
    availableStock: number,
    nowUtc: Date,
  ): Result<void> {
    if (!this._items.has(bookId.value)) {
      return Result.fail(CartErrors.ItemNotFound);
    }

    if (quantity.value > availableStock) {
      return Result.fail(CartErrors.ExceedsAvailableStock(quantity.value, availableStock));
    }

    this._items.set(bookId.value, CartItem.create(bookId, quantity));
    this._updatedAtUtc = nowUtc;
    return Result.ok(undefined);
  }

  /** Functional Requirement — Shopping Cart: "Users can add books to a shopping cart." */
  public removeItem(bookId: BookId, nowUtc: Date): Result<void> {
    if (!this._items.has(bookId.value)) {
      return Result.fail(CartErrors.ItemNotFound);
    }

    this._items.delete(bookId.value);
    this._updatedAtUtc = nowUtc;
    return Result.ok(undefined);
  }

  /** Functional Requirement — Shopping Cart: "Users can add books to a shopping cart." */
  public clear(nowUtc: Date): void {
    this._items.clear();
    this._updatedAtUtc = nowUtc;
  }
}

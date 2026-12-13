/**
 * Layer: Domain (Ordering)
 */

import { Result } from '../../../shared/kernel';
import { CartErrors, ShoppingCart } from '../../cart';
import { Book } from '../../catalog';
import { Order } from '../entities/order.entity';
import { OrderErrors } from '../errors/order.errors';
import { OrderId } from '../value-objects/order-id.value-object';
import { OrderItem } from '../value-objects/order-item.value-object';
import { PaymentMethod } from '../value-objects/payment-method.value-object';
import { ShippingAddress } from '../value-objects/shipping-address.value-object';

export interface PlaceOrderFromCartParams {
  readonly orderId: OrderId;
  readonly cart: ShoppingCart;
  readonly catalogBooks: ReadonlyArray<Book>;
  readonly paymentMethod: PaymentMethod;
  readonly shippingAddress: ShippingAddress;
  readonly nowUtc: Date;
  readonly eventId: string;
}

export interface PlaceOrderFromCartOutcome {
  readonly order: Order;
  readonly updatedBooks: ReadonlyArray<Book>;
  readonly clearedCart: ShoppingCart;
}

/**
 * Stateless Domain Service coordinating cash-only order placement across
 * ShoppingCart, Book catalog inventory, and Order aggregates.
 */
export class OrderPlacementDomainService {
  public placeFromCart(params: PlaceOrderFromCartParams): Result<PlaceOrderFromCartOutcome> {
    if (params.cart.isEmpty()) {
      return Result.fail(CartErrors.EmptyCart);
    }

    const bookMap = new Map<string, Book>(
      params.catalogBooks.map((book) => [book.id.value, book]),
    );

    // First validate all cart items against current catalog & stock before mutating any aggregate
    for (const cartItem of params.cart.items) {
      const book = bookMap.get(cartItem.bookId.value);
      if (!book) {
        return Result.fail(OrderErrors.BookUnavailable(cartItem.bookId.value));
      }
      const stockCheck = book.stock.deduct(cartItem.quantity.value, book.title.value);
      if (stockCheck.isFailure) {
        return Result.fail(stockCheck.error);
      }
    }

    const orderItems: OrderItem[] = [];
    const updatedBooks: Book[] = [];

    for (const cartItem of params.cart.items) {
      const book = bookMap.get(cartItem.bookId.value)!;
      const deductResult = book.deductStock(cartItem.quantity.value, params.nowUtc);
      if (deductResult.isFailure) {
        return Result.fail(deductResult.error);
      }
      updatedBooks.push(book);

      const itemResult = OrderItem.create({
        bookId: book.id,
        bookTitle: book.title.value,
        bookAuthor: book.author.value,
        unitPrice: book.price,
        quantity: cartItem.quantity.value,
      });
      if (itemResult.isFailure) {
        return Result.fail(itemResult.error);
      }
      orderItems.push(itemResult.value);
    }

    const orderResult = Order.place({
      id: params.orderId,
      userId: params.cart.userId,
      items: orderItems,
      paymentMethod: params.paymentMethod,
      shippingAddress: params.shippingAddress,
      nowUtc: params.nowUtc,
      eventId: params.eventId,
    });

    if (orderResult.isFailure) {
      return Result.fail(orderResult.error);
    }

    params.cart.clear(params.nowUtc);

    return Result.ok({
      order: orderResult.value,
      updatedBooks,
      clearedCart: params.cart,
    });
  }
}

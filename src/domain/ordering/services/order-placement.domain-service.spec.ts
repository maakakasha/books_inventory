/**
 * Layer: Domain Unit Tests (Ordering)
 */

import { BookId, Money, UserId } from '../../../shared/kernel';
import { CartId, CartItemQuantity, ShoppingCart } from '../../cart';
import {
  AuthorName,
  Book,
  BookTitle,
  CategoryName,
  StockQuantity,
} from '../../catalog';
import { OrderErrors } from '../errors/order.errors';
import { OrderId } from '../value-objects/order-id.value-object';
import { PaymentMethod } from '../value-objects/payment-method.value-object';
import { ShippingAddress } from '../value-objects/shipping-address.value-object';
import { OrderPlacementDomainService } from './order-placement.domain-service';

describe('OrderPlacementDomainService (Domain)', () => {
  const service = new OrderPlacementDomainService();
  const nowUtc = new Date('2026-01-02T12:00:00.000Z');

  function makeBook(id: string, title: string, price: number, stock: number): Book {
    return Book.create({
      id: BookId.fromTrusted(id),
      title: BookTitle.create(title).value,
      author: AuthorName.create('Author').value,
      category: CategoryName.create('Science Fiction').value,
      price: Money.fromMajorUnits(price).value,
      stock: StockQuantity.create(stock).value,
      isbn: null,
      description: '',
      nowUtc,
      eventId: `evt-${id}`,
    }).value;
  }

  it('rejects non-cash payment methods', () => {
    const result = PaymentMethod.create('CREDIT_CARD');
    expect(result.isFailure).toBe(true);
    expect(result.error.code).toBe(OrderErrors.UnsupportedPaymentMethod.code);
  });

  it('places a cash-only order, deducts stock, and clears the cart', () => {
    const book1 = makeBook('b1', 'Dune', 20, 5);
    const book2 = makeBook('b2', 'Foundation', 15, 3);

    const cart = ShoppingCart.createForUser({
      id: CartId.fromTrusted('cart-1'),
      userId: UserId.fromTrusted('user-1'),
      nowUtc,
    });
    cart.addItem(book1.id, CartItemQuantity.create(2).value, book1.stock.value, nowUtc);
    cart.addItem(book2.id, CartItemQuantity.create(1).value, book2.stock.value, nowUtc);

    const outcome = service.placeFromCart({
      orderId: OrderId.fromTrusted('order-1'),
      cart,
      catalogBooks: [book1, book2],
      paymentMethod: PaymentMethod.CASH,
      shippingAddress: ShippingAddress.create('123 Book Lane, Library City').value,
      nowUtc,
      eventId: 'evt-order-1',
    });

    expect(outcome.isSuccess).toBe(true);
    expect(outcome.value.order.paymentMethod.value).toBe('CASH');
    expect(outcome.value.order.totalAmount.amount).toBe(55);
    expect(outcome.value.order.items).toHaveLength(2);
    expect(book1.stock.value).toBe(3);
    expect(book2.stock.value).toBe(2);
    expect(cart.isEmpty()).toBe(true);
  });

  it('does not mutate stock or clear cart when one item has insufficient stock', () => {
    const book1 = makeBook('b1', 'Dune', 20, 5);
    const book2 = makeBook('b2', 'Foundation', 15, 2);

    const cart = ShoppingCart.createForUser({
      id: CartId.fromTrusted('cart-1'),
      userId: UserId.fromTrusted('user-1'),
      nowUtc,
    });
    cart.addItem(book1.id, CartItemQuantity.create(2).value, 5, nowUtc);
    cart.addItem(book2.id, CartItemQuantity.create(2).value, 2, nowUtc);

    // Simulate stock dropping before checkout
    book2.deductStock(1, nowUtc);

    const outcome = service.placeFromCart({
      orderId: OrderId.fromTrusted('order-2'),
      cart,
      catalogBooks: [book1, book2],
      paymentMethod: PaymentMethod.CASH,
      shippingAddress: ShippingAddress.create('123 Book Lane, Library City').value,
      nowUtc,
      eventId: 'evt-order-2',
    });

    expect(outcome.isFailure).toBe(true);
    expect(outcome.error.code).toBe('Book.InsufficientStock');
    expect(book1.stock.value).toBe(5);
    expect(book2.stock.value).toBe(1);
    expect(cart.isEmpty()).toBe(false);
  });
});

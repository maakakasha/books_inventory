/**
 * Layer: Domain Unit Tests (Ordering)
 */

import { BookId, Money, UserId } from '../../../shared/kernel';
import {
  AuthorName,
  Book,
  BookTitle,
  CategoryName,
  StockQuantity,
} from '../../catalog';
import { Order } from '../entities/order.entity';
import { OrderId } from '../value-objects/order-id.value-object';
import { OrderItem } from '../value-objects/order-item.value-object';
import { OrderStatus } from '../value-objects/order-status.value-object';
import { PaymentMethod } from '../value-objects/payment-method.value-object';
import { ShippingAddress } from '../value-objects/shipping-address.value-object';
import { OrderStatusTransitionDomainService } from './order-status-transition.domain-service';

describe('OrderStatusTransitionDomainService (Domain)', () => {
  const service = new OrderStatusTransitionDomainService();
  const nowUtc = new Date('2026-01-03T10:00:00.000Z');

  function makeBook(id: string, stock: number): Book {
    return Book.create({
      id: BookId.fromTrusted(id),
      title: BookTitle.create(`Book ${id}`).value,
      author: AuthorName.create('Author').value,
      category: CategoryName.create('Literature').value,
      price: Money.fromMajorUnits(15).value,
      stock: StockQuantity.create(stock).value,
      isbn: null,
      description: '',
      nowUtc,
      eventId: `evt-book-${id}`,
    }).value;
  }

  function makeOrder(items: ReadonlyArray<{ bookId: string; quantity: number }>): Order {
    return Order.place({
      id: OrderId.fromTrusted('order-1'),
      userId: UserId.fromTrusted('user-1'),
      items: items.map(
        (i) =>
          OrderItem.create({
            bookId: BookId.fromTrusted(i.bookId),
            bookTitle: `Book ${i.bookId}`,
            bookAuthor: 'Author',
            unitPrice: Money.fromMajorUnits(15).value,
            quantity: i.quantity,
          }).value,
      ),
      paymentMethod: PaymentMethod.CASH,
      shippingAddress: ShippingAddress.create('123 Library Way').value,
      nowUtc,
      eventId: 'evt-place-1',
    }).value;
  }

  it('transitions PENDING -> CONFIRMED without restocking books', () => {
    const book = makeBook('b1', 5);
    const order = makeOrder([{ bookId: 'b1', quantity: 2 }]);

    const result = service.transition({
      order,
      nextStatus: OrderStatus.CONFIRMED,
      catalogBooks: [book],
      nowUtc,
      eventId: 'evt-status-1',
    });

    expect(result.isSuccess).toBe(true);
    expect(result.value.order.status.value).toBe('CONFIRMED');
    expect(result.value.restockedBooks).toHaveLength(0);
    expect(book.stock.value).toBe(5);
  });

  it('restocks existing catalog books when order is CANCELLED and ignores deleted books', () => {
    const book1 = makeBook('b1', 5);
    const order = makeOrder([
      { bookId: 'b1', quantity: 2 },
      { bookId: 'deleted-book', quantity: 3 },
    ]);

    const result = service.transition({
      order,
      nextStatus: OrderStatus.CANCELLED,
      catalogBooks: [book1],
      nowUtc,
      eventId: 'evt-cancel-1',
    });

    expect(result.isSuccess).toBe(true);
    expect(result.value.order.status.value).toBe('CANCELLED');
    expect(result.value.restockedBooks).toHaveLength(1);
    expect(book1.stock.value).toBe(7);
  });

  it('rejects invalid transition DELIVERED -> CANCELLED without mutating stock', () => {
    const book = makeBook('b1', 5);
    const order = makeOrder([{ bookId: 'b1', quantity: 2 }]);
    order.transitionStatus(OrderStatus.CONFIRMED, nowUtc, 'evt-1');
    order.transitionStatus(OrderStatus.DELIVERED, nowUtc, 'evt-2');

    const result = service.transition({
      order,
      nextStatus: OrderStatus.CANCELLED,
      catalogBooks: [book],
      nowUtc,
      eventId: 'evt-3',
    });

    expect(result.isFailure).toBe(true);
    expect(result.error.code).toBe('Order.InvalidStatusTransition');
    expect(book.stock.value).toBe(5);
  });
});

/**
 * Layer: Application Unit Tests (Ordering)
 */

import {
  AuthorName,
  Book,
  BookRepository,
  BookTitle,
  CategoryName,
  StockQuantity,
} from '../../../domain/catalog';
import {
  Order,
  OrderId,
  OrderItem,
  OrderRepository,
  OrderStatusTransitionDomainService,
  PaymentMethod,
  ShippingAddress,
} from '../../../domain/ordering';
import { DomainEventPublisher, UnitOfWork } from '../../../shared/application';
import { BookId, DateTimeProvider, IdGenerator, Money, UserId } from '../../../shared/kernel';
import { OrderReadStore } from '../abstractions/order-read-store';
import { OrderDto } from '../dtos/order.dtos';
import { UpdateOrderStatusUseCase } from './update-order-status.use-case';

describe('UpdateOrderStatusUseCase (Application)', () => {
  const nowUtc = new Date('2026-02-01T00:00:00.000Z');

  function createFixtures() {
    const order = Order.place({
      id: OrderId.fromTrusted('order-1'),
      userId: UserId.fromTrusted('user-1'),
      items: [
        OrderItem.create({
          bookId: BookId.fromTrusted('book-1'),
          bookTitle: 'Dune',
          bookAuthor: 'Frank Herbert',
          unitPrice: Money.fromMajorUnits(20).value,
          quantity: 2,
        }).value,
      ],
      paymentMethod: PaymentMethod.CASH,
      shippingAddress: ShippingAddress.create('123 Book Street').value,
      nowUtc,
      eventId: 'evt-place',
    }).value;
    order.clearDomainEvents();

    const book = Book.create({
      id: BookId.fromTrusted('book-1'),
      title: BookTitle.create('Dune').value,
      author: AuthorName.create('Frank Herbert').value,
      category: CategoryName.create('Science Fiction').value,
      price: Money.fromMajorUnits(20).value,
      stock: StockQuantity.create(5).value,
      isbn: null,
      description: '',
      nowUtc,
      eventId: 'evt-book',
    }).value;

    const orderRepository: jest.Mocked<OrderRepository> = {
      findById: jest.fn().mockResolvedValue(order),
      save: jest.fn().mockResolvedValue(undefined),
    };

    const bookRepository: jest.Mocked<BookRepository> = {
      findById: jest.fn(),
      findByIds: jest.fn().mockResolvedValue([book]),
      findByIsbn: jest.fn(),
      save: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn(),
    };

    const orderReadStore: jest.Mocked<OrderReadStore> = {
      findByUserId: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn().mockImplementation(async () => ({
        id: order.id.value,
        userId: order.userId.value,
        userEmail: 'reader@example.com',
        userFullName: 'Reader',
        status: order.status.value,
        paymentMethod: 'CASH',
        shippingAddress: order.shippingAddress.value,
        totalAmount: order.totalAmount.amount,
        totalAmountCents: order.totalAmount.amountCents,
        currency: order.totalAmount.currency,
        items: [],
        placedAtUtc: order.placedAtUtc.toISOString(),
        updatedAtUtc: order.updatedAtUtc.toISOString(),
      }) as OrderDto),
    };

    const unitOfWork: jest.Mocked<UnitOfWork> = {
      saveChangesAsync: jest.fn().mockResolvedValue(undefined),
    };

    const clock: DateTimeProvider = { utcNow: () => nowUtc };
    const idGenerator: IdGenerator = { generate: () => 'evt-status' };
    const eventPublisher: jest.Mocked<DomainEventPublisher> = {
      publishAsync: jest.fn().mockResolvedValue(undefined),
    };

    const useCase = new UpdateOrderStatusUseCase(
      orderRepository,
      bookRepository,
      orderReadStore,
      new OrderStatusTransitionDomainService(),
      unitOfWork,
      clock,
      idGenerator,
      eventPublisher,
    );

    return { useCase, order, book, orderRepository, bookRepository, unitOfWork };
  }

  it('skips querying bookRepository on non-cancelling transitions (Purity + Performance)', async () => {
    const { useCase, bookRepository, orderRepository, unitOfWork } = createFixtures();

    const result = await useCase.execute({ orderId: 'order-1', status: 'CONFIRMED' });

    expect(result.isSuccess).toBe(true);
    expect(result.value.status).toBe('CONFIRMED');
    expect(bookRepository.findByIds).not.toHaveBeenCalled();
    expect(bookRepository.save).not.toHaveBeenCalled();
    expect(orderRepository.save).toHaveBeenCalledTimes(1);
    expect(unitOfWork.saveChangesAsync).toHaveBeenCalledTimes(1);
  });

  it('loads and restocks catalog books when transitioning to CANCELLED', async () => {
    const { useCase, book, bookRepository, orderRepository, unitOfWork } = createFixtures();

    const result = await useCase.execute({ orderId: 'order-1', status: 'CANCELLED' });

    expect(result.isSuccess).toBe(true);
    expect(result.value.status).toBe('CANCELLED');
    expect(bookRepository.findByIds).toHaveBeenCalledTimes(1);
    expect(bookRepository.save).toHaveBeenCalledTimes(1);
    expect(book.stock.value).toBe(7);
    expect(orderRepository.save).toHaveBeenCalledTimes(1);
    expect(unitOfWork.saveChangesAsync).toHaveBeenCalledTimes(1);
  });
});

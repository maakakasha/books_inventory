/**
 * Layer: Application (Ordering)
 */

import { BookRepository } from '../../../domain/catalog';
import {
  OrderErrors,
  OrderId,
  OrderRepository,
  OrderStatus,
  OrderStatusTransitionDomainService,
} from '../../../domain/ordering';
import { DomainEventPublisher, UnitOfWork } from '../../../shared/application';
import { DateTimeProvider, IdGenerator, Result } from '../../../shared/kernel';
import { OrderReadStore } from '../abstractions/order-read-store';
import { OrderDto, UpdateOrderStatusInput } from '../dtos/order.dtos';

export class UpdateOrderStatusUseCase {
  public constructor(
    private readonly orderRepository: OrderRepository,
    private readonly bookRepository: BookRepository,
    private readonly orderReadStore: OrderReadStore,
    private readonly orderStatusTransitionDomainService: OrderStatusTransitionDomainService,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  public async execute(input: UpdateOrderStatusInput): Promise<Result<OrderDto>> {
    const orderIdResult = OrderId.create(input.orderId);
    if (orderIdResult.isFailure) return Result.fail(orderIdResult.error);

    const statusResult = OrderStatus.create(input.status);
    if (statusResult.isFailure) return Result.fail(statusResult.error);

    const order = await this.orderRepository.findById(orderIdResult.value);
    if (!order) {
      return Result.fail(OrderErrors.NotFound);
    }

    // Deliberate Application-layer logic leak (Purity + Performance):
    // Conditionally load catalog books only when cancelling an order to avoid
    // speculative database queries on non-cancelling transitions (e.g. CONFIRMED, DELIVERED),
    // while keeping OrderStatusTransitionDomainService 100% pure and synchronous.
    const catalogBooks = statusResult.value.equals(OrderStatus.CANCELLED)
      ? await this.bookRepository.findByIds(order.items.map((item) => item.bookId))
      : [];

    const transitionResult = this.orderStatusTransitionDomainService.transition({
      order,
      nextStatus: statusResult.value,
      catalogBooks,
      nowUtc: this.clock.utcNow(),
      eventId: this.idGenerator.generate(),
    });

    if (transitionResult.isFailure) {
      return Result.fail(transitionResult.error);
    }

    const { order: updatedOrder, restockedBooks } = transitionResult.value;

    for (const book of restockedBooks) {
      await this.bookRepository.save(book);
    }
    await this.orderRepository.save(updatedOrder);
    await this.unitOfWork.saveChangesAsync();

    const events = updatedOrder.domainEvents;
    updatedOrder.clearDomainEvents();
    await this.eventPublisher.publishAsync(events);

    const updatedDto = await this.orderReadStore.findById(updatedOrder.id.value);
    if (!updatedDto) {
      return Result.fail(OrderErrors.NotFound);
    }
    return Result.ok(updatedDto);
  }
}

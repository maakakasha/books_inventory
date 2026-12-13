/**
 * Layer: Application (Ordering)
 */

import { CartErrors, ShoppingCartRepository } from '../../../domain/cart';
import { BookRepository } from '../../../domain/catalog';
import {
  OrderErrors,
  OrderId,
  OrderPlacementDomainService,
  OrderRepository,
  PaymentMethod,
  ShippingAddress,
} from '../../../domain/ordering';
import { DomainEventPublisher, UnitOfWork } from '../../../shared/application';
import { DateTimeProvider, IdGenerator, Result, UserId } from '../../../shared/kernel';
import { OrderReadStore } from '../abstractions/order-read-store';
import { OrderDto, PlaceOrderInput } from '../dtos/order.dtos';

export class PlaceCashOrderUseCase {
  public constructor(
    private readonly orderRepository: OrderRepository,
    private readonly cartRepository: ShoppingCartRepository,
    private readonly bookRepository: BookRepository,
    private readonly orderReadStore: OrderReadStore,
    private readonly orderPlacementDomainService: OrderPlacementDomainService,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  public async execute(input: PlaceOrderInput): Promise<Result<OrderDto>> {
    const userIdResult = UserId.create(input.userId);
    if (userIdResult.isFailure) return Result.fail(userIdResult.error);

    const paymentMethodResult = PaymentMethod.create(input.paymentMethod);
    if (paymentMethodResult.isFailure) return Result.fail(paymentMethodResult.error);

    const shippingAddressResult = ShippingAddress.create(input.shippingAddress);
    if (shippingAddressResult.isFailure) return Result.fail(shippingAddressResult.error);

    const cart = await this.cartRepository.findByUserId(userIdResult.value);
    // Deliberate Application-layer logic leak (Purity + Performance):
    // Short-circuit before querying catalog books when the user has no persisted cart or an empty cart.
    if (!cart || cart.isEmpty()) {
      return Result.fail(CartErrors.EmptyCart);
    }

    const bookIds = cart.items.map((item) => item.bookId);
    const catalogBooks = await this.bookRepository.findByIds(bookIds);

    const placementResult = this.orderPlacementDomainService.placeFromCart({
      orderId: OrderId.fromTrusted(this.idGenerator.generate()),
      cart,
      catalogBooks,
      paymentMethod: paymentMethodResult.value,
      shippingAddress: shippingAddressResult.value,
      nowUtc: this.clock.utcNow(),
      eventId: this.idGenerator.generate(),
    });

    if (placementResult.isFailure) {
      return Result.fail(placementResult.error);
    }

    const { order, updatedBooks, clearedCart } = placementResult.value;

    for (const book of updatedBooks) {
      await this.bookRepository.save(book);
    }
    await this.orderRepository.save(order);
    await this.cartRepository.save(clearedCart);

    await this.unitOfWork.saveChangesAsync();

    const events = order.domainEvents;
    order.clearDomainEvents();
    await this.eventPublisher.publishAsync(events);

    const createdDto = await this.orderReadStore.findById(order.id.value);
    if (!createdDto) {
      return Result.fail(OrderErrors.NotFound);
    }
    return Result.ok(createdDto);
  }
}

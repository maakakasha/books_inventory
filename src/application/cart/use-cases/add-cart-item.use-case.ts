/**
 * Layer: Application (Cart)
 */

import {
  CartId,
  CartItemQuantity,
  ShoppingCart,
  ShoppingCartRepository,
} from '../../../domain/cart';
import { BookErrors, BookRepository } from '../../../domain/catalog';
import { UnitOfWork } from '../../../shared/application';
import { BookId, DateTimeProvider, IdGenerator, Result, UserId } from '../../../shared/kernel';
import { CartReadStore } from '../abstractions/cart-read-store';
import { AddCartItemInput, ShoppingCartDto } from '../dtos/cart.dtos';

/**
 * Functional Requirement — Shopping Cart: "Users can add books to a shopping cart."
 */
export class AddCartItemUseCase {
  public constructor(
    private readonly cartRepository: ShoppingCartRepository,
    private readonly bookRepository: BookRepository,
    private readonly cartReadStore: CartReadStore,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
  ) {}

  public async execute(input: AddCartItemInput): Promise<Result<ShoppingCartDto>> {
    const userIdResult = UserId.create(input.userId);
    if (userIdResult.isFailure) return Result.fail(userIdResult.error);

    const bookIdResult = BookId.create(input.bookId);
    if (bookIdResult.isFailure) return Result.fail(bookIdResult.error);

    const quantityResult = CartItemQuantity.create(input.quantity);
    if (quantityResult.isFailure) return Result.fail(quantityResult.error);

    const book = await this.bookRepository.findById(bookIdResult.value);
    if (!book) {
      return Result.fail(BookErrors.NotFound);
    }

    const nowUtc = this.clock.utcNow();
    let cart = await this.cartRepository.findByUserId(userIdResult.value);
    if (!cart) {
      cart = ShoppingCart.createForUser({
        id: CartId.fromTrusted(this.idGenerator.generate()),
        userId: userIdResult.value,
        nowUtc,
      });
    }

    const addResult = cart.addItem(book.id, quantityResult.value, book.stock.value, nowUtc);
    if (addResult.isFailure) {
      return Result.fail(addResult.error);
    }

    await this.cartRepository.save(cart);
    await this.unitOfWork.saveChangesAsync();

    const dto = await this.cartReadStore.getCartForUser(userIdResult.value.value);
    return Result.ok(dto);
  }
}

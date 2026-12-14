/**
 * Layer: Application (Cart)
 */

import {
  CartErrors,
  CartItemQuantity,
  ShoppingCartRepository,
} from '../../../domain/cart';
import { BookErrors, BookRepository } from '../../../domain/catalog';
import { UnitOfWork } from '../../../shared/application';
import { BookId, DateTimeProvider, Result, UserId } from '../../../shared/kernel';
import { CartReadStore } from '../abstractions/cart-read-store';
import { ShoppingCartDto, UpdateCartItemInput } from '../dtos/cart.dtos';

/**
 * Functional Requirement — Shopping Cart: "Users can add books to a shopping cart."
 */
export class UpdateCartItemQuantityUseCase {
  public constructor(
    private readonly cartRepository: ShoppingCartRepository,
    private readonly bookRepository: BookRepository,
    private readonly cartReadStore: CartReadStore,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
  ) {}

  public async execute(input: UpdateCartItemInput): Promise<Result<ShoppingCartDto>> {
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

    const cart = await this.cartRepository.findByUserId(userIdResult.value);
    if (!cart) {
      return Result.fail(CartErrors.ItemNotFound);
    }

    const updateResult = cart.updateItemQuantity(
      book.id,
      quantityResult.value,
      book.stock.value,
      this.clock.utcNow(),
    );
    if (updateResult.isFailure) {
      return Result.fail(updateResult.error);
    }

    await this.cartRepository.save(cart);
    await this.unitOfWork.saveChangesAsync();

    const dto = await this.cartReadStore.getCartForUser(userIdResult.value.value);
    return Result.ok(dto);
  }
}

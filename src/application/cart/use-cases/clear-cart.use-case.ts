/**
 * Layer: Application (Cart)
 */

import { ShoppingCartRepository } from '../../../domain/cart';
import { UnitOfWork } from '../../../shared/application';
import { DateTimeProvider, Result, UserId } from '../../../shared/kernel';
import { CartReadStore } from '../abstractions/cart-read-store';
import { ShoppingCartDto } from '../dtos/cart.dtos';

/**
 * Functional Requirement — Shopping Cart: "Users can add books to a shopping cart."
 */
export class ClearCartUseCase {
  public constructor(
    private readonly cartRepository: ShoppingCartRepository,
    private readonly cartReadStore: CartReadStore,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
  ) {}

  public async execute(rawUserId: string): Promise<Result<ShoppingCartDto>> {
    const userIdResult = UserId.create(rawUserId);
    if (userIdResult.isFailure) return Result.fail(userIdResult.error);

    const cart = await this.cartRepository.findByUserId(userIdResult.value);
    if (cart) {
      cart.clear(this.clock.utcNow());
      await this.cartRepository.save(cart);
      await this.unitOfWork.saveChangesAsync();
    }

    const dto = await this.cartReadStore.getCartForUser(userIdResult.value.value);
    return Result.ok(dto);
  }
}

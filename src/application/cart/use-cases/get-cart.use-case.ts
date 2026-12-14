/**
 * Layer: Application (Cart)
 */

import { Result, UserId } from '../../../shared/kernel';
import { CartReadStore } from '../abstractions/cart-read-store';
import { ShoppingCartDto } from '../dtos/cart.dtos';

/**
 * Functional Requirement — Shopping Cart: "Users can add books to a shopping cart."
 */
export class GetCartUseCase {
  public constructor(private readonly cartReadStore: CartReadStore) {}

  public async execute(rawUserId: string): Promise<Result<ShoppingCartDto>> {
    const userIdResult = UserId.create(rawUserId);
    if (userIdResult.isFailure) return Result.fail(userIdResult.error);

    const dto = await this.cartReadStore.getCartForUser(userIdResult.value.value);
    return Result.ok(dto);
  }
}

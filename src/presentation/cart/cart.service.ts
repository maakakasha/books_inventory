/**
 * Layer: Presentation (Cart - NestJS Module Facade)
 */

import { Injectable } from '@nestjs/common';
import {
  AddCartItemInput,
  ShoppingCartDto,
  UpdateCartItemInput,
} from '../../application/cart/dtos/cart.dtos';
import { AddCartItemUseCase } from '../../application/cart/use-cases/add-cart-item.use-case';
import { ClearCartUseCase } from '../../application/cart/use-cases/clear-cart.use-case';
import { GetCartUseCase } from '../../application/cart/use-cases/get-cart.use-case';
import { RemoveCartItemUseCase } from '../../application/cart/use-cases/remove-cart-item.use-case';
import { UpdateCartItemQuantityUseCase } from '../../application/cart/use-cases/update-cart-item-quantity.use-case';
import { Result } from '../../shared/kernel';

@Injectable()
export class CartService {
  public constructor(
    private readonly getCartUseCase: GetCartUseCase,
    private readonly addCartItemUseCase: AddCartItemUseCase,
    private readonly updateCartItemQuantityUseCase: UpdateCartItemQuantityUseCase,
    private readonly removeCartItemUseCase: RemoveCartItemUseCase,
    private readonly clearCartUseCase: ClearCartUseCase,
  ) {}

  public getCart(userId: string): Promise<Result<ShoppingCartDto>> {
    return this.getCartUseCase.execute(userId);
  }

  public addItem(input: AddCartItemInput): Promise<Result<ShoppingCartDto>> {
    return this.addCartItemUseCase.execute(input);
  }

  public updateItemQuantity(input: UpdateCartItemInput): Promise<Result<ShoppingCartDto>> {
    return this.updateCartItemQuantityUseCase.execute(input);
  }

  public removeItem(userId: string, bookId: string): Promise<Result<ShoppingCartDto>> {
    return this.removeCartItemUseCase.execute(userId, bookId);
  }

  public clearCart(userId: string): Promise<Result<ShoppingCartDto>> {
    return this.clearCartUseCase.execute(userId);
  }
}

/**
 * Layer: Application (Cart)
 */

import { ShoppingCartDto } from '../dtos/cart.dtos';

export abstract class CartReadStore {
  public abstract getCartForUser(userId: string): Promise<ShoppingCartDto>;
}

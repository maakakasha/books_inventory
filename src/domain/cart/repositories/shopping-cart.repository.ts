/**
 * Layer: Domain (Cart)
 */

import { UserId } from '../../../shared/kernel';
import { ShoppingCart } from '../entities/shopping-cart.entity';

export abstract class ShoppingCartRepository {
  public abstract findByUserId(userId: UserId): Promise<ShoppingCart | null>;
  public abstract save(cart: ShoppingCart): Promise<void>;
}

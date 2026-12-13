/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import {
  CartId,
  CartItem,
  CartItemQuantity,
  ShoppingCart,
  ShoppingCartRepository,
} from '../../../../domain/cart';
import { BookId, UserId } from '../../../../shared/kernel';
import { SqliteDatabaseService } from '../sqlite-database.service';
import { SqliteUnitOfWork } from '../sqlite-unit-of-work';

interface CartRow {
  id: string;
  user_id: string;
  updated_at_utc: string;
}

interface CartItemRow {
  book_id: string;
  quantity: number;
}

@Injectable()
export class SqliteShoppingCartRepository extends ShoppingCartRepository {
  public constructor(
    private readonly database: SqliteDatabaseService,
    private readonly unitOfWork: SqliteUnitOfWork,
  ) {
    super();
  }

  public async findByUserId(userId: UserId): Promise<ShoppingCart | null> {
    const cartRow = this.database.connection
      .prepare('SELECT id, user_id, updated_at_utc FROM shopping_carts WHERE user_id = ?')
      .get(userId.value) as CartRow | undefined;

    if (!cartRow) {
      return null;
    }

    const itemRows = this.database.connection
      .prepare('SELECT book_id, quantity FROM shopping_cart_items WHERE cart_id = ?')
      .all(cartRow.id) as unknown as CartItemRow[];

    const items = itemRows.map((row) =>
      CartItem.create(BookId.fromTrusted(row.book_id), CartItemQuantity.fromTrusted(row.quantity)),
    );

    return ShoppingCart.reconstitute({
      id: CartId.fromTrusted(cartRow.id),
      userId: UserId.fromTrusted(cartRow.user_id),
      items,
      updatedAtUtc: new Date(cartRow.updated_at_utc),
    });
  }

  public async save(cart: ShoppingCart): Promise<void> {
    const itemsSnapshot = cart.items.map((item) => ({
      bookId: item.bookId.value,
      quantity: item.quantity.value,
    }));

    this.unitOfWork.enqueue((db) => {
      db.prepare(
        `INSERT INTO shopping_carts (id, user_id, updated_at_utc)
         VALUES (?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET updated_at_utc = excluded.updated_at_utc`,
      ).run(cart.id.value, cart.userId.value, cart.updatedAtUtc.toISOString());

      db.prepare('DELETE FROM shopping_cart_items WHERE cart_id = ?').run(cart.id.value);

      const insertItem = db.prepare(
        'INSERT INTO shopping_cart_items (cart_id, book_id, quantity) VALUES (?, ?, ?)',
      );
      for (const item of itemsSnapshot) {
        insertItem.run(cart.id.value, item.bookId, item.quantity);
      }
    });
  }
}

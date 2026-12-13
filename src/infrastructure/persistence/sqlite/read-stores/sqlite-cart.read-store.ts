/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import { CartReadStore } from '../../../../application/cart/abstractions/cart-read-store';
import { CartItemDto, ShoppingCartDto } from '../../../../application/cart/dtos/cart.dtos';
import { Money } from '../../../../shared/kernel';
import { SqliteDatabaseService } from '../sqlite-database.service';

interface CartHeaderRow {
  id: string;
  updated_at_utc: string;
}

interface CartJoinedItemRow {
  book_id: string;
  title: string;
  author: string;
  category: string;
  price_cents: number;
  currency: string;
  stock: number;
  quantity: number;
}

@Injectable()
export class SqliteCartReadStore extends CartReadStore {
  public constructor(private readonly database: SqliteDatabaseService) {
    super();
  }

  public async getCartForUser(userId: string): Promise<ShoppingCartDto> {
    const header = this.database.connection
      .prepare('SELECT id, updated_at_utc FROM shopping_carts WHERE user_id = ?')
      .get(userId) as CartHeaderRow | undefined;

    if (!header) {
      return {
        userId,
        items: [],
        itemCount: 0,
        totalAmount: 0,
        totalAmountCents: 0,
        currency: Money.DEFAULT_CURRENCY,
        updatedAtUtc: null,
      };
    }

    const rows = this.database.connection
      .prepare(
        `SELECT
           sci.book_id,
           b.title,
           b.author,
           b.category,
           b.price_cents,
           b.currency,
           b.stock,
           sci.quantity
         FROM shopping_cart_items sci
         INNER JOIN books b ON b.id = sci.book_id
         WHERE sci.cart_id = ?
         ORDER BY b.title COLLATE NOCASE ASC`,
      )
      .all(header.id) as unknown as CartJoinedItemRow[];

    let totalAmountCents = 0;
    let itemCount = 0;
    const currency = rows[0]?.currency ?? Money.DEFAULT_CURRENCY;

    const items: CartItemDto[] = rows.map((row) => {
      const lineTotalCents = row.price_cents * row.quantity;
      totalAmountCents += lineTotalCents;
      itemCount += row.quantity;

      return {
        bookId: row.book_id,
        title: row.title,
        author: row.author,
        category: row.category,
        unitPrice: Number((row.price_cents / 100).toFixed(2)),
        unitPriceCents: row.price_cents,
        currency: row.currency,
        quantity: row.quantity,
        lineTotal: Number((lineTotalCents / 100).toFixed(2)),
        lineTotalCents,
        availableStock: row.stock,
      };
    });

    return {
      userId,
      items,
      itemCount,
      totalAmount: Number((totalAmountCents / 100).toFixed(2)),
      totalAmountCents,
      currency,
      updatedAtUtc: header.updated_at_utc,
    };
  }
}

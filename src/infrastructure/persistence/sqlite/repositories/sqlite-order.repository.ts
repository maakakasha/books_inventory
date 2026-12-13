/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import {
  Order,
  OrderId,
  OrderItem,
  OrderRepository,
  OrderStatus,
  PaymentMethod,
  ShippingAddress,
} from '../../../../domain/ordering';
import { BookId, Money, UserId } from '../../../../shared/kernel';
import { SqliteDatabaseService } from '../sqlite-database.service';
import { SqliteUnitOfWork } from '../sqlite-unit-of-work';

interface OrderRow {
  id: string;
  user_id: string;
  status: string;
  payment_method: string;
  shipping_address: string;
  total_amount_cents: number;
  currency: string;
  placed_at_utc: string;
  updated_at_utc: string;
}

interface OrderItemRow {
  book_id: string;
  book_title: string;
  book_author: string;
  unit_price_cents: number;
  currency: string;
  quantity: number;
  line_total_cents: number;
}

@Injectable()
export class SqliteOrderRepository extends OrderRepository {
  public constructor(
    private readonly database: SqliteDatabaseService,
    private readonly unitOfWork: SqliteUnitOfWork,
  ) {
    super();
  }

  public async findById(id: OrderId): Promise<Order | null> {
    const orderRow = this.database.connection
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id.value) as OrderRow | undefined;

    if (!orderRow) {
      return null;
    }

    const itemRows = this.database.connection
      .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC')
      .all(orderRow.id) as unknown as OrderItemRow[];

    const items = itemRows.map(
      (row) =>
        OrderItem.create({
          bookId: BookId.fromTrusted(row.book_id),
          bookTitle: row.book_title,
          bookAuthor: row.book_author,
          unitPrice: Money.fromCents(row.unit_price_cents, row.currency).value,
          quantity: row.quantity,
        }).value,
    );

    const status = OrderStatus.create(orderRow.status).value;
    const paymentMethod = PaymentMethod.create(orderRow.payment_method).value;
    const totalAmount = Money.fromCents(orderRow.total_amount_cents, orderRow.currency).value;

    return Order.reconstitute({
      id: OrderId.fromTrusted(orderRow.id),
      userId: UserId.fromTrusted(orderRow.user_id),
      items,
      totalAmount,
      paymentMethod,
      status,
      shippingAddress: ShippingAddress.fromTrusted(orderRow.shipping_address),
      placedAtUtc: new Date(orderRow.placed_at_utc),
      updatedAtUtc: new Date(orderRow.updated_at_utc),
    });
  }

  public async save(order: Order): Promise<void> {
    const itemsSnapshot = order.items.map((item) => ({
      bookId: item.bookId.value,
      bookTitle: item.bookTitle,
      bookAuthor: item.bookAuthor,
      unitPriceCents: item.unitPrice.amountCents,
      currency: item.unitPrice.currency,
      quantity: item.quantity,
      lineTotalCents: item.lineTotal.amountCents,
    }));

    this.unitOfWork.enqueue((db) => {
      const existing = db.prepare('SELECT id FROM orders WHERE id = ?').get(order.id.value);

      if (existing) {
        db.prepare(
          'UPDATE orders SET status = ?, updated_at_utc = ? WHERE id = ?',
        ).run(order.status.value, order.updatedAtUtc.toISOString(), order.id.value);
      } else {
        db.prepare(
          `INSERT INTO orders (
             id, user_id, status, payment_method, shipping_address,
             total_amount_cents, currency, placed_at_utc, updated_at_utc
           )
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          order.id.value,
          order.userId.value,
          order.status.value,
          order.paymentMethod.value,
          order.shippingAddress.value,
          order.totalAmount.amountCents,
          order.totalAmount.currency,
          order.placedAtUtc.toISOString(),
          order.updatedAtUtc.toISOString(),
        );

        const insertItem = db.prepare(
          `INSERT INTO order_items (
             order_id, book_id, book_title, book_author,
             unit_price_cents, currency, quantity, line_total_cents
           )
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        );

        for (const item of itemsSnapshot) {
          insertItem.run(
            order.id.value,
            item.bookId,
            item.bookTitle,
            item.bookAuthor,
            item.unitPriceCents,
            item.currency,
            item.quantity,
            item.lineTotalCents,
          );
        }
      }
    });
  }
}

/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable } from '@nestjs/common';
import { OrderReadStore } from '../../../../application/ordering/abstractions/order-read-store';
import {
  AdminOrdersFilterInput,
  OrderDto,
  OrderItemDto,
} from '../../../../application/ordering/dtos/order.dtos';
import { OrderStatusValue, PaymentMethodValue } from '../../../../domain/ordering';
import { SqliteDatabaseService } from '../sqlite-database.service';

interface OrderJoinedRow {
  id: string;
  user_id: string;
  user_email: string;
  user_full_name: string;
  status: OrderStatusValue;
  payment_method: PaymentMethodValue;
  shipping_address: string;
  total_amount_cents: number;
  currency: string;
  placed_at_utc: string;
  updated_at_utc: string;
}

interface OrderItemRow {
  order_id: string;
  book_id: string;
  book_title: string;
  book_author: string;
  unit_price_cents: number;
  currency: string;
  quantity: number;
  line_total_cents: number;
}

@Injectable()
export class SqliteOrderReadStore extends OrderReadStore {
  public constructor(private readonly database: SqliteDatabaseService) {
    super();
  }

  public async findByUserId(userId: string): Promise<ReadonlyArray<OrderDto>> {
    const orderRows = this.database.connection
      .prepare(
        `SELECT
           o.*,
           u.email as user_email,
           u.full_name as user_full_name
         FROM orders o
         INNER JOIN users u ON u.id = o.user_id
         WHERE o.user_id = ?
         ORDER BY o.placed_at_utc DESC`,
      )
      .all(userId) as unknown as OrderJoinedRow[];

    return this.attachItems(orderRows);
  }

  public async findAll(filter?: AdminOrdersFilterInput): Promise<ReadonlyArray<OrderDto>> {
    const conditions: string[] = [];
    const params: string[] = [];

    if (filter?.status) {
      conditions.push('o.status = ?');
      params.push(filter.status);
    }

    if (filter?.userId) {
      conditions.push('o.user_id = ?');
      params.push(filter.userId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const orderRows = this.database.connection
      .prepare(
        `SELECT
           o.*,
           u.email as user_email,
           u.full_name as user_full_name
         FROM orders o
         INNER JOIN users u ON u.id = o.user_id
         ${whereClause}
         ORDER BY o.placed_at_utc DESC`,
      )
      .all(...params) as unknown as OrderJoinedRow[];

    return this.attachItems(orderRows);
  }

  public async findById(orderId: string): Promise<OrderDto | null> {
    const orderRow = this.database.connection
      .prepare(
        `SELECT
           o.*,
           u.email as user_email,
           u.full_name as user_full_name
         FROM orders o
         INNER JOIN users u ON u.id = o.user_id
         WHERE o.id = ?`,
      )
      .get(orderId) as OrderJoinedRow | undefined;

    if (!orderRow) {
      return null;
    }

    const [dto] = this.attachItems([orderRow]);
    return dto;
  }

  private attachItems(orderRows: ReadonlyArray<OrderJoinedRow>): OrderDto[] {
    if (orderRows.length === 0) {
      return [];
    }

    const placeholders = orderRows.map(() => '?').join(', ');
    const orderIds = orderRows.map((o) => o.id);

    const itemRows = this.database.connection
      .prepare(
        `SELECT
           order_id, book_id, book_title, book_author,
           unit_price_cents, currency, quantity, line_total_cents
         FROM order_items
         WHERE order_id IN (${placeholders})
         ORDER BY id ASC`,
      )
      .all(...orderIds) as unknown as OrderItemRow[];

    const itemsByOrder = new Map<string, OrderItemDto[]>();
    for (const row of itemRows) {
      const list = itemsByOrder.get(row.order_id) ?? [];
      list.push({
        bookId: row.book_id,
        bookTitle: row.book_title,
        bookAuthor: row.book_author,
        unitPrice: Number((row.unit_price_cents / 100).toFixed(2)),
        unitPriceCents: row.unit_price_cents,
        currency: row.currency,
        quantity: row.quantity,
        lineTotal: Number((row.line_total_cents / 100).toFixed(2)),
        lineTotalCents: row.line_total_cents,
      });
      itemsByOrder.set(row.order_id, list);
    }

    return orderRows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      userEmail: row.user_email,
      userFullName: row.user_full_name,
      status: row.status,
      paymentMethod: row.payment_method,
      shippingAddress: row.shipping_address,
      totalAmount: Number((row.total_amount_cents / 100).toFixed(2)),
      totalAmountCents: row.total_amount_cents,
      currency: row.currency,
      items: itemsByOrder.get(row.id) ?? [],
      placedAtUtc: row.placed_at_utc,
      updatedAtUtc: row.updated_at_utc,
    }));
  }
}

/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

@Injectable()
export class SqliteDatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(SqliteDatabaseService.name);
  private readonly db: DatabaseSync;

  public constructor() {
    const dbPath = process.env.DATABASE_PATH?.trim() || path.join(process.cwd(), 'data', 'bookstore.sqlite');
    const isMemory = dbPath === ':memory:';

    if (!isMemory) {
      const parentDir = path.dirname(dbPath);
      if (!fs.existsSync(parentDir)) {
        fs.mkdirSync(parentDir, { recursive: true });
      }
    }

    this.db = new DatabaseSync(dbPath);
    this.configurePragmas(isMemory);
    this.runMigrations();
    this.logger.log(`SQLite database initialized (${isMemory ? ':memory:' : dbPath}).`);
  }

  public get connection(): DatabaseSync {
    return this.db;
  }

  public onModuleDestroy(): void {
    this.db.close();
  }

  private configurePragmas(isMemory: boolean): void {
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    if (!isMemory) {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
  }

  private runMigrations(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        full_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('CUSTOMER', 'ADMIN')),
        created_at_utc TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS books (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        category TEXT NOT NULL,
        category_slug TEXT NOT NULL,
        price_cents INTEGER NOT NULL CHECK (price_cents > 0),
        currency TEXT NOT NULL DEFAULT 'USD',
        stock INTEGER NOT NULL CHECK (stock >= 0),
        isbn TEXT UNIQUE,
        description TEXT NOT NULL DEFAULT '',
        created_at_utc TEXT NOT NULL,
        updated_at_utc TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_books_category_slug ON books (category_slug);
      CREATE INDEX IF NOT EXISTS idx_books_title ON books (title COLLATE NOCASE);
      CREATE INDEX IF NOT EXISTS idx_books_author ON books (author COLLATE NOCASE);

      CREATE TABLE IF NOT EXISTS shopping_carts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        updated_at_utc TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS shopping_cart_items (
        cart_id TEXT NOT NULL REFERENCES shopping_carts(id) ON DELETE CASCADE,
        book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        PRIMARY KEY (cart_id, book_id)
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id),
        status TEXT NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'DELIVERED', 'CANCELLED')),
        payment_method TEXT NOT NULL CHECK (payment_method = 'CASH'),
        shipping_address TEXT NOT NULL,
        total_amount_cents INTEGER NOT NULL CHECK (total_amount_cents >= 0),
        currency TEXT NOT NULL DEFAULT 'USD',
        placed_at_utc TEXT NOT NULL,
        updated_at_utc TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id, placed_at_utc DESC);
      CREATE INDEX IF NOT EXISTS idx_orders_placed_at ON orders (placed_at_utc DESC);

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        book_id TEXT NOT NULL,
        book_title TEXT NOT NULL,
        book_author TEXT NOT NULL,
        unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
        currency TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0)
      );

      CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);
    `);
  }
}

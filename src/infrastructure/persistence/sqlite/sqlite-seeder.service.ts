/**
 * Layer: Infrastructure (SQLite Persistence)
 */

import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { PasswordHasher } from '../../../application/identity/abstractions/password-hasher';
import {
  AuthorName,
  Book,
  BookRepository,
  BookTitle,
  CategoryName,
  Isbn,
  StockQuantity,
} from '../../../domain/catalog';
import { Email, FullName, User, UserRepository, UserRole } from '../../../domain/identity';
import { UnitOfWork } from '../../../shared/application';
import { BookId, DateTimeProvider, IdGenerator, Money, UserId } from '../../../shared/kernel';
import { SqliteDatabaseService } from './sqlite-database.service';

@Injectable()
export class SqliteSeederService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SqliteSeederService.name);

  public constructor(
    private readonly database: SqliteDatabaseService,
    private readonly userRepository: UserRepository,
    private readonly bookRepository: BookRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: DateTimeProvider,
    private readonly idGenerator: IdGenerator,
  ) {}

  public async onApplicationBootstrap(): Promise<void> {
    if (process.env.SEED_DATABASE === 'false') {
      return;
    }

    await this.seedUsersIfEmpty();
    await this.seedBooksIfEmpty();
  }

  private async seedUsersIfEmpty(): Promise<void> {
    const row = this.database.connection.prepare('SELECT COUNT(*) as count FROM users').get() as {
      count: number;
    };
    if (row.count > 0) {
      return;
    }

    const nowUtc = this.clock.utcNow();
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin123!';
    const customerPassword = process.env.DEFAULT_CUSTOMER_PASSWORD || 'Reader123!';

    const admin = User.register({
      id: UserId.fromTrusted(this.idGenerator.generate()),
      email: Email.create(process.env.DEFAULT_ADMIN_EMAIL || 'admin@bookstore.local').value,
      fullName: FullName.create('Bookstore Admin').value,
      passwordHash: await this.passwordHasher.hash(adminPassword),
      role: UserRole.ADMIN,
      nowUtc,
      eventId: this.idGenerator.generate(),
    }).value;

    const customer = User.register({
      id: UserId.fromTrusted(this.idGenerator.generate()),
      email: Email.create('reader@bookstore.local').value,
      fullName: FullName.create('Jane Reader').value,
      passwordHash: await this.passwordHasher.hash(customerPassword),
      role: UserRole.CUSTOMER,
      nowUtc,
      eventId: this.idGenerator.generate(),
    }).value;

    await this.userRepository.save(admin);
    await this.userRepository.save(customer);
    await this.unitOfWork.saveChangesAsync();

    this.logger.log('Seeded default admin and customer accounts.');
  }

  private async seedBooksIfEmpty(): Promise<void> {
    const row = this.database.connection.prepare('SELECT COUNT(*) as count FROM books').get() as {
      count: number;
    };
    if (row.count > 0) {
      return;
    }

    const nowUtc = this.clock.utcNow();
    const initialBooks = [
      {
        title: 'Dune',
        author: 'Frank Herbert',
        category: 'Science Fiction',
        price: 18.99,
        stock: 25,
        isbn: '9780441013593',
        description: 'Epic science fiction saga set on the desert planet Arrakis.',
      },
      {
        title: 'The Left Hand of Darkness',
        author: 'Ursula K. Le Guin',
        category: 'Science Fiction',
        price: 16.5,
        stock: 15,
        isbn: '9780441478125',
        description: 'A lone human emissary is sent to Winter, an icy alien world.',
      },
      {
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        category: 'Literature',
        price: 12.99,
        stock: 30,
        isbn: '9780141439518',
        description: 'Classic English novel of manners, marriage, and society.',
      },
      {
        title: 'Crime and Punishment',
        author: 'Fyodor Dostoevsky',
        category: 'Literature',
        price: 15.0,
        stock: 20,
        isbn: '9780143058144',
        description: 'Psychological exploration of guilt and redemption in St. Petersburg.',
      },
      {
        title: 'Murder on the Orient Express',
        author: 'Agatha Christie',
        category: 'Mystery',
        price: 14.25,
        stock: 18,
        isbn: '9780062693662',
        description: 'Hercule Poirot investigates a murder aboard a snowbound train.',
      },
      {
        title: 'Clean Architecture',
        author: 'Robert C. Martin',
        category: 'Technology',
        price: 34.99,
        stock: 12,
        isbn: '9780134494166',
        description: 'A craftsman guide to software structure and design.',
      },
    ];

    for (const seed of initialBooks) {
      const book = Book.create({
        id: BookId.fromTrusted(this.idGenerator.generate()),
        title: BookTitle.create(seed.title).value,
        author: AuthorName.create(seed.author).value,
        category: CategoryName.create(seed.category).value,
        price: Money.fromMajorUnits(seed.price).value,
        stock: StockQuantity.create(seed.stock).value,
        isbn: Isbn.create(seed.isbn).value,
        description: seed.description,
        nowUtc,
        eventId: this.idGenerator.generate(),
      }).value;

      await this.bookRepository.save(book);
    }

    await this.unitOfWork.saveChangesAsync();
    this.logger.log(`Seeded ${initialBooks.length} initial catalog books.`);
  }
}

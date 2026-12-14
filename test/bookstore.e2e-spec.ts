/**
 * End-to-End Integration Tests (NestJS HTTP + In-Memory SQLite)
 */

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Bookstore E-Commerce Backend (E2E)', () => {
  let app: INestApplication;
  let adminToken: string;
  let customerToken: string;
  let secondCustomerToken: string;
  let customerUserId: string;
  let duneBookId: string;
  let prideBookId: string;

  beforeAll(async () => {
    process.env.DATABASE_PATH = ':memory:';
    process.env.SEED_DATABASE = 'true';
    process.env.JWT_SECRET = 'test-secret-key';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    // Authenticate seeded admin
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@bookstore.local', password: 'Admin123!' })
      .expect(200);
    adminToken = adminLogin.body.accessToken;

    // Register two customers
    const reg1 = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'alice@example.com',
        fullName: 'Alice Reader',
        password: 'Password123!',
      })
      .expect(201);
    customerToken = reg1.body.accessToken;
    customerUserId = reg1.body.user.id;

    const reg2 = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'bob@example.com',
        fullName: 'Bob Buyer',
        password: 'Password123!',
      })
      .expect(201);
    secondCustomerToken = reg2.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Browse by Category & Search', () => {
    it('lists categories with book counts', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/books/categories')
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(4);
      const sciFi = res.body.find((c: { slug: string }) => c.slug === 'science-fiction');
      expect(sciFi).toMatchObject({
        category: 'Science Fiction',
        slug: 'science-fiction',
        bookCount: 2,
      });
    });

    it('browses books filtered by category slug or name', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/books')
        .query({ category: 'science-fiction' })
        .expect(200);

      expect(res.body.total).toBe(2);
      expect(res.body.items.every((b: { category: string }) => b.category === 'Science Fiction')).toBe(true);
      duneBookId = res.body.items.find((b: { title: string }) => b.title === 'Dune').id;
    });

    it('searches books by author or title via dedicated search endpoint', async () => {
      const byAuthor = await request(app.getHttpServer())
        .get('/api/books/search')
        .query({ search: 'Austen' })
        .expect(200);
      expect(byAuthor.body.total).toBe(1);
      expect(byAuthor.body.items[0].title).toBe('Pride and Prejudice');
      prideBookId = byAuthor.body.items[0].id;

      const byTitle = await request(app.getHttpServer())
        .get('/api/books/search')
        .query({ title: 'Orient Express' })
        .expect(200);
      expect(byTitle.body.total).toBe(1);
      expect(byTitle.body.items[0].author).toBe('Agatha Christie');
    });
  });

  describe('2. Shopping Cart', () => {
    it('adds, updates, and removes books in the authenticated user cart', async () => {
      const addRes = await request(app.getHttpServer())
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ bookId: duneBookId, quantity: 2 })
        .expect(200);

      expect(addRes.body.itemCount).toBe(2);
      expect(addRes.body.items).toHaveLength(1);
      expect(addRes.body.totalAmount).toBe(37.98);

      // Add second book
      const addSecond = await request(app.getHttpServer())
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ bookId: prideBookId, quantity: 1 })
        .expect(200);
      expect(addSecond.body.items).toHaveLength(2);

      // Update quantity
      const patchRes = await request(app.getHttpServer())
        .patch(`/api/cart/items/${prideBookId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 2 })
        .expect(200);
      expect(patchRes.body.itemCount).toBe(4);

      // Remove second book
      const delRes = await request(app.getHttpServer())
        .delete(`/api/cart/items/${prideBookId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);
      expect(delRes.body.items).toHaveLength(1);
      expect(delRes.body.itemCount).toBe(2);
    });
  });

  describe('3. Cash-Only Orders & Order History', () => {
    let placedOrderId: string;

    it('rejects non-cash payment methods', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddress: '42 Reading Street, Booktown',
          paymentMethod: 'CREDIT_CARD',
        })
        .expect(422);

      expect(res.body.code).toBe('Order.UnsupportedPaymentMethod');
    });

    it('places a cash-only order, deducts stock, and empties the cart', async () => {
      const orderRes = await request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddress: '42 Reading Street, Booktown',
          paymentMethod: 'CASH',
        })
        .expect(201);

      placedOrderId = orderRes.body.id;
      expect(orderRes.body.paymentMethod).toBe('CASH');
      expect(orderRes.body.status).toBe('PENDING');
      expect(orderRes.body.totalAmount).toBe(37.98);
      expect(orderRes.body.items).toHaveLength(1);
      expect(orderRes.body.items[0].quantity).toBe(2);

      // Cart is now empty
      const cartRes = await request(app.getHttpServer())
        .get('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);
      expect(cartRes.body.items).toHaveLength(0);

      // Stock was deducted from 25 -> 23
      const bookRes = await request(app.getHttpServer())
        .get(`/api/books/${duneBookId}`)
        .expect(200);
      expect(bookRes.body.stock).toBe(23);
    });

    it('lets user view their order history and blocks other users from viewing it', async () => {
      const historyRes = await request(app.getHttpServer())
        .get('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(historyRes.body).toHaveLength(1);
      expect(historyRes.body[0].id).toBe(placedOrderId);

      // Second customer cannot view Alice's order
      await request(app.getHttpServer())
        .get(`/api/orders/${placedOrderId}`)
        .set('Authorization', `Bearer ${secondCustomerToken}`)
        .expect(403);
    });
  });

  describe('4. Admin Catalog Management & Admin Order Management', () => {
    let createdBookId: string;
    let secondCustomerOrderId: string;

    it('blocks non-admin users from admin catalog and order routes', async () => {
      await request(app.getHttpServer())
        .post('/api/admin/books')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          title: 'Unauthorized Book',
          author: 'Nobody',
          category: 'Fiction',
          price: 10,
          stock: 5,
        })
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('allows admin to add, update, and delete books', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/admin/books')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Neuromancer',
          author: 'William Gibson',
          category: 'Science Fiction',
          price: 17.5,
          stock: 10,
          isbn: '978-0-441-56959-5',
          description: 'Cyberpunk classic.',
        })
        .expect(201);
      createdBookId = created.body.id;
      expect(created.body.isbn).toBe('9780441569595');

      const updated = await request(app.getHttpServer())
        .patch(`/api/admin/books/${createdBookId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 19.99, stock: 8 })
        .expect(200);
      expect(updated.body.price).toBe(19.99);
      expect(updated.body.stock).toBe(8);

      // Bob places an order for this new book before admin deletes it
      await request(app.getHttpServer())
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${secondCustomerToken}`)
        .send({ bookId: createdBookId, quantity: 1 })
        .expect(200);

      const bobOrder = await request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${secondCustomerToken}`)
        .send({ shippingAddress: '99 Cyber Ave, Neo City' })
        .expect(201);
      secondCustomerOrderId = bobOrder.body.id;

      // Admin deletes the book
      await request(app.getHttpServer())
        .delete(`/api/admin/books/${createdBookId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/books/${createdBookId}`)
        .expect(404);
    });

    it('allows admin to view all orders across all users and update status', async () => {
      const allOrders = await request(app.getHttpServer())
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(allOrders.body).toHaveLength(2);
      const emails = allOrders.body.map((o: { userEmail: string }) => o.userEmail);
      expect(emails).toContain('alice@example.com');
      expect(emails).toContain('bob@example.com');

      // Filter by userId
      const aliceOrders = await request(app.getHttpServer())
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ userId: customerUserId })
        .expect(200);
      expect(aliceOrders.body).toHaveLength(1);

      // Update status on Bob's order
      const confirmed = await request(app.getHttpServer())
        .patch(`/api/admin/orders/${secondCustomerOrderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'CONFIRMED' })
        .expect(200);
      expect(confirmed.body.status).toBe('CONFIRMED');
      // Book snapshot still preserved in order even though book was deleted from catalog
      expect(confirmed.body.items[0].bookTitle).toBe('Neuromancer');
    });
  });
});

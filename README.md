# Bookstore E-Commerce Backend (NestJS + SQLite)

A Clean Architecture + tactical DDD NestJS backend using SQLite (`node:sqlite`) for a single-bookstore e-commerce system.

## Architecture

Follows strict inward dependency inversion with pure, framework-free single-method Application Use Cases and cohesive NestJS Module Facades:

- **`src/shared/`** — Pure Shared Kernel primitives (`Entity`, `ValueObject`, `TypedId`, `Result`, `DomainError`, `Money`, `Guard`, `DateTimeProvider`, `IdGenerator`) and cross-context Application abstraction (`UnitOfWork`). Zero external dependencies.
- **`src/domain/`** — Pure, synchronous, framework-free DDD bounded contexts (`identity`, `catalog`, `cart`, `ordering`) with aggregates, value objects, domain error catalogues, `abstract class` repository contracts, and pure Domain Services (`OrderPlacementDomainService`, `OrderStatusTransitionDomainService`).
- **`src/application/`** — Pure, framework-free single-method Application Use Cases (`execute(...)`), input/output DTOs, and `abstract class` read-store/port contracts (`CatalogReadStore`, `CartReadStore`, `OrderReadStore`, `PasswordHasher`, `TokenService`). Zero NestJS, HTTP, or database imports.
- **`src/infrastructure/`** — SQLite persistence (`SqliteDatabaseService`, `SqliteUnitOfWork`, repositories, read stores, seeder) and concrete services (`ScryptPasswordHasher`, `JwtTokenService`, `SystemDateTimeProvider`, `UuidIdGenerator`).
- **`src/presentation/`** — NestJS REST controllers, thin cohesive NestJS Module Facade Services (`AuthService`, `CatalogService`, `CartService`, `OrdersService` — importing Application Use Cases only), `class-validator` request DTOs, `JwtAuthGuard`, `RolesGuard`, `UnitOfWorkMiddleware`, and `DomainError` -> `HttpException` mapping.
- **`src/modules/`** — NestJS `@Module` composition root binding `abstract class` contracts to concrete Infrastructure implementations and wiring pure Domain Services & Application Use Cases via `useFactory`.

See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for a full layer-by-layer breakdown (including portability notes for Supabase Edge Functions / Deno) and [ADR-0001](docs/adr/0001-pure-domain-use-case-orchestration-and-nestjs-facade.md) for the core architectural verdicts.

## Getting Started

```bash
npm install
npm run start:dev
```

Server listens on `http://localhost:3000/api` by default.

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP server port |
| `DATABASE_PATH` | `data/bookstore.sqlite` | SQLite database file path (`:memory:` for in-memory) |
| `JWT_SECRET` | dev fallback | Secret used to sign Bearer JWTs |
| `SEED_DATABASE` | `true` | Set to `false` to skip initial user & catalog seeding |
| `DEFAULT_ADMIN_EMAIL` | `admin@bookstore.local` | Seeded admin email |
| `DEFAULT_ADMIN_PASSWORD` | `Admin123!` | Seeded admin password |

### Seeded Accounts

- **Admin:** `admin@bookstore.local` / `Admin123!`
- **Customer:** `reader@bookstore.local` / `Reader123!`

## API Endpoints (`/api`)

### Auth
- `POST /api/auth/register` — Register a customer account
- `POST /api/auth/login` — Log in and obtain a Bearer JWT
- `GET /api/auth/me` — Get current authenticated user profile

### Catalog (Public)
- `GET /api/books/categories` — List all categories with book counts
- `GET /api/books` — Browse books organized by category (`?category=science-fiction`, `?page=1&limit=20`)
- `GET /api/books/search` — Search books by author or book title (`?search=term`, `?title=...`, `?author=...`, `?page=1&limit=20`)
- `GET /api/books/:id` — Get details for a single book

### Shopping Cart (Authenticated)
- `GET /api/cart` — View current user's cart
- `POST /api/cart/items` — Add book to cart (`{ bookId, quantity }`)
- `PATCH /api/cart/items/:bookId` — Update item quantity (`{ quantity }`)
- `DELETE /api/cart/items/:bookId` — Remove book from cart
- `DELETE /api/cart` — Clear cart

### Orders (Authenticated, Cash-Only)
- `POST /api/orders` — Place a cash-only order from the current cart (`{ shippingAddress, paymentMethod?: "CASH" }`; non-cash methods are rejected)
- `GET /api/orders` — View current user's order history
- `GET /api/orders/:id` — View details of a specific order belonging to the current user

### Admin Catalog Management (`ADMIN` Role)
- `POST /api/admin/books` — Add a new book
- `PATCH /api/admin/books/:id` — Update book details/stock/price
- `DELETE /api/admin/books/:id` — Delete a book from catalog (past order snapshots remain intact)

### Admin Order Management (`ADMIN` Role)
- `GET /api/admin/orders` — View all orders across all users (`?status=PENDING`, `?userId=...`)
- `GET /api/admin/orders/:id` — View any order's details
- `PATCH /api/admin/orders/:id/status` — Transition order status (`PENDING` -> `CONFIRMED` -> `DELIVERED`, or `CANCELLED` which restocks books)

## Scripts

```bash
npm run typecheck   # Strict TypeScript check
npm run build       # Compile NestJS project
npm test            # Pure domain unit tests
npm run test:e2e    # Full HTTP + SQLite E2E test suite
```

# Architecture & Design Guide

This document provides a comprehensive overview of the **Books Inventory / Bookstore E-Commerce Backend**—its functional scope, layer-by-layer architecture, tactical Domain-Driven Design (DDD) patterns, intentional trade-offs, and portability considerations (including migrating to **Supabase Edge Functions / Deno**).

---

## 1. Project Scope & Bounded Contexts

### Functional Requirements
The system implements a single-bookstore e-commerce backend covering seven functional requirements:

1. **Browse by Category:** *"Users can browse books organized by category (such as science fiction or literature)."*
2. **Search:** *"Users can search for books by author or book title."*
3. **Shopping Cart:** *"Users can add books to a shopping cart."*
4. **Cash-Only Orders:** *"Users can place orders using cash only (payment integration is not required at this stage)."*
5. **Order History:** *"Users can view their past order history."*
6. **Admin Catalog Management:** *"An admin can add, update, or delete books."*
7. **Admin Order Management:** *"The admin can view all orders across all users."*

### Explicitly Out of Scope
- Reviews and ratings
- Recommendations engine
- Payment gateway integration (enforced as a domain invariant in `PaymentMethod`)
- Multi-seller marketplace

### Bounded Contexts
| Context | Type | Responsibility |
| --- | --- | --- |
| **`identity`** | Supporting Subdomain | User registration, credential login, profile lookup, and `CUSTOMER` / `ADMIN` roles enabling authenticated user and admin workflows. |
| **`catalog`** | Core / Domain | Book inventory, categories (with normalized slugs), ISBN uniqueness, pricing, stock levels, category browsing, and title/author search. |
| **`cart`** | Core / Domain | Per-user shopping cart lifecycle (adding, updating quantity, removing items, clearing) validated against available stock and per-item limits. |
| **`ordering`** | Core / Domain | Cash-only order placement, purchase-time item snapshotting, customer order history, admin cross-user order viewing, and fulfillment status transitions with cancellation restocking. |

---

## 2. Dependency Rule & Layer Topology

Dependencies point strictly **inward**. Outer layers depend on inner abstractions; inner layers know nothing about frameworks, HTTP, or SQLite.

```mermaid
flowchart TB
  subgraph Outer["Outer Circle (Framework & I/O)"]
    Presentation["Presentation<br/>(NestJS Controllers, Facade Services, Guards, Request DTOs)"]
    Modules["Composition Root<br/>(NestJS @Module Wiring)"]
    Infrastructure["Infrastructure<br/>(SQLite Repositories, Read Stores, UnitOfWork, JWT, Scrypt)"]
  end

  subgraph Core["Application Core (100% Pure TypeScript — Zero NestJS / DB / HTTP)"]
    Application["Application<br/>(Single-Method Use Cases, Input/Output DTOs, Read Store & Port Contracts)"]
    Domain["Domain<br/>(Entities, Value Objects, Pure Domain Services, Errors, Repository Contracts)"]
    Shared["Shared<br/>(Shared Kernel Primitives + UnitOfWork Abstraction)"]
  end

  Presentation --> Application
  Modules --> Presentation
  Modules --> Application
  Modules --> Domain
  Modules --> Infrastructure
  Infrastructure --> Application
  Infrastructure --> Domain
  Infrastructure --> Shared
  Application --> Domain
  Application --> Shared
  Domain --> Shared
```

### Hard Isolation Rules
- **`src/shared/`**: Zero external package imports; zero imports from `domain/`, `application/`, `infrastructure/`, or `presentation/`.
- **`src/domain/`**: Imports **only** from `src/shared/kernel/`. Never imports `UnitOfWork`, `src/application/`, `@nestjs/*`, `node:*`, or any database/HTTP library.
- **`src/application/`**: Imports **only** from `src/domain/` and `src/shared/`. Zero `@nestjs/*`, zero SQLite, zero `HttpException` or Express types.
- **`src/presentation/*/*.service.ts` (NestJS Module Facades)**: Import **Application Use Cases and DTOs only**—never Domain Services, repositories, or `UnitOfWork`.
- **`src/infrastructure/`**: Houses all concrete SQLite persistence and crypto/JWT adapters—never placed inside `Application`.

---

## 3. Layer-by-Layer Architecture & Patterns

### Layer 1: Shared (`src/shared/`)

Split intentionally into two subdirectories to enforce what `Domain` may import:

1. **Shared Kernel (`src/shared/kernel/`) — usable by `Domain` & `Application`:**
   - **`Entity<TId>`**: Identity-based base class (`id`, `equals()`). Deliberately minimal with no domain-event queue.
   - **`ValueObject<TProps>` & `TypedId`**: Immutable, structurally compared base classes (`Object.freeze`) eliminating primitive obsession.
   - **Cross-context IDs (`UserId`, `BookId`)**: Owned by one context and referenced by others, housed in Shared Kernel to prevent tangled ID definitions.
   - **`Money`**: Immutable integer-cent monetary value object (`amountCents`, `currency`, `add()`, `multiply()`), avoiding floating-point precision bugs.
   - **`Result<T>` & `DomainError`**: Explicit success/failure return type with typed categories (`Validation`, `NotFound`, `Conflict`, `Unauthorized`, `Forbidden`, `BusinessRule`). Business failures are returned as values rather than thrown as exceptions.
   - **`Guard`**: Reusable validation predicates (`isNullOrEmpty`, `isPositiveInteger`, `isNonNegativeInteger`, `hasLengthBetween`).
   - **`DateTimeProvider` & `IdGenerator`**: `abstract class` contracts decoupling core logic from `new Date()` and `crypto.randomUUID()`.

2. **Shared Application Abstractions (`src/shared/application/`) — usable by `Application` & `Infrastructure` only:**
   - **`UnitOfWork`**: `abstract class` defining `saveChangesAsync(): Promise<void>`, establishing an explicit transactional commit boundary without leaking SQLite details into Application. `Domain` never imports this directory.

**Example — Explicit `Result<T>` & `Money` Value Object ([`src/shared/kernel/money.ts`](../src/shared/kernel/money.ts)):**

```ts
const unitPrice = Money.fromMajorUnits(18.99, 'USD');
if (unitPrice.isFailure) {
  return Result.fail(unitPrice.error); // DomainError { code: 'Money.InvalidAmount', type: 'Validation' }
}

const lineTotal = unitPrice.value.multiply(2); // Money { amountCents: 3798, currency: 'USD' }
```

---

### Layer 2: Domain (`src/domain/<context>/`)

100% pure, synchronous, framework-free TypeScript encapsulating core business rules and invariants.

#### Entities (`Book`, `User`, `ShoppingCart`, `Order`)
- **Encapsulation:** Private backing fields, `private constructor`, no public mutable setters.
- **Two distinct construction entry points:**
  - **Domain Creation Factories** (`Book.create`, `User.register`, `ShoppingCart.createForUser`, `Order.place`): Enforce creation invariants (e.g., `Book` price must be `> 0`, `Order` must have `>= 1` item and computes `totalAmount` from item line totals, always starts as `PENDING`).
  - **Persistence Hydration (`reconstitute(props)`)**: Synchronous, zero-I/O static factory taking a typed `*Props` interface (`ReconstituteBookProps`, `ReconstituteShoppingCartProps`, etc.). Used exclusively by concrete repositories to rebuild saved rows without bypassing private constructors or introducing ORM decorators into `Domain`.
- **Standardized Member Ordering & Traceability:**
  - Members follow: `private fields` → `private constructor` → `getters` → `static factories` → `private helpers` → `// --- Business Behavior ---` → `public domain methods`.
  - Every entity business method carries a JSDoc comment quoting the **exact verbatim functional requirement** owned by that bounded context (never paraphrased and never citing another bounded context's requirements).
- **Registry Pattern for Multi-Field Partial Updates (`Book.updateDetails`):**
  - Uses a private, strongly typed static registry (`Book.fieldUpdaters`) pairing optional `validate` hooks with `apply` handlers, invoked via private `validateFieldUpdate` and `applyFieldUpdate` helpers.
  - Runs all validations *before* applying any update (in-memory atomicity) and replaces private field references without making Value Objects mutable.

#### Value Objects
- Immutable, self-validating types rejecting invalid state at construction time:
  - Identity: `Email`, `FullName`, `UserRole` (`CUSTOMER` | `ADMIN`).
  - Catalog: `BookTitle`, `AuthorName`, `CategoryName` (with normalized `slug`), `Isbn` (ISBN-10/13 normalization), `StockQuantity` (`deduct()`, `restock()`).
  - Cart: `CartId`, `CartItem`, `CartItemQuantity` (1–99 cap, `add()`).
  - Ordering: `OrderId`, `PaymentMethod` (strictly enforces `'CASH'` only, rejecting any online payment method), `OrderStatus` (state machine `canTransitionTo`: `PENDING -> CONFIRMED -> DELIVERED`, or `CANCELLED`), `ShippingAddress`, `OrderItem` (immutable purchase-time snapshot of title, author, unit price, and line total so future catalog edits/deletions never corrupt historical orders).
- Behavioral Value Objects (`StockQuantity`, `CartItemQuantity`, `OrderStatus`, `Money`) also carry the `// --- Business Behavior ---` marker before their behavior methods.

#### Static Domain Error Catalogues
- `UserErrors`, `BookErrors`, `CartErrors`, `OrderErrors` centralize predictable failure codes and messages (`Book.InsufficientStock`, `Order.UnsupportedPaymentMethod`, `Order.InvalidStatusTransition`, etc.).

#### Pure Synchronous Domain Services (No Domain Events)
- **`OrderPlacementDomainService`**: Coordinates multi-aggregate cash order placement across `ShoppingCart`, `Book[]`, and `Order`. Uses a two-phase in-memory strategy: validates **all** items and stock first, then deducts stock, snapshots `OrderItem`s, places `Order`, and clears `ShoppingCart`, returning `{ order, updatedBooks, clearedCart }`.
- **`OrderStatusTransitionDomainService`**: Coordinates `Order.transitionStatus(...)` and restocks existing catalog `Book`s when transitioning to `CANCELLED` (gracefully skipping books deleted from the catalog).
- **Why Domain Services instead of Domain Events?**
  - Distributed brokers (Kafka/RabbitMQ + Outbox + Sagas) add unnecessary infrastructure and budget overhead for a small monolith.
  - In-process events introduce crash-window data loss (if the process dies after commit before listeners finish) and hidden control flow ("action at a distance").
  - Pure Domain Services + a single ACID `UnitOfWork` transaction keep cross-aggregate mutations atomic, linear, and cheap.

#### Repository Contracts (`abstract class`)
- `UserRepository`, `BookRepository`, `ShoppingCartRepository`, `OrderRepository` live in `src/domain/<context>/repositories/`.
- Work strictly with Domain Entities and Value Objects—never DTOs, pagination, or cross-table joins.
- Defined as TypeScript `abstract class` rather than `interface` so they survive compilation as runtime DI tokens (eliminating `Symbol` token registries in NestJS).

**Example — Entity Registry Partial Update, Hydration & Verbatim Requirement Quote ([`src/domain/catalog/entities/book.entity.ts`](../src/domain/catalog/entities/book.entity.ts)):**

```ts
export class Book extends Entity<BookId> {
  private static readonly fieldUpdaters: BookFieldUpdaterRegistry = {
    price: {
      validate: (value) =>
        value.amountCents <= 0 ? Result.fail(BookErrors.InvalidPrice) : Result.ok(undefined),
      apply: (book, value) => {
        book._price = value;
      },
    },
    // ...title, author, category, stock, isbn, description
  };

  public static reconstitute(props: ReconstituteBookProps): Book {
    return new Book(props);
  }

  // --- Business Behavior ---

  /** Functional Requirement — Admin Catalog Management: "An admin can add, update, or delete books." */
  public updateDetails(params: UpdateBookParams): Result<void> {
    const fields = Object.keys(Book.fieldUpdaters) as UpdatableBookField[];

    for (const field of fields) {
      const validation = this.validateFieldUpdate(field, params);
      if (validation.isFailure) return validation; // fail before mutating anything
    }

    for (const field of fields) {
      this.applyFieldUpdate(field, params);
    }

    this._updatedAtUtc = params.nowUtc;
    return Result.ok(undefined);
  }
}
```

**Example — Pure Synchronous Domain Service ([`src/domain/ordering/services/order-placement.domain-service.ts`](../src/domain/ordering/services/order-placement.domain-service.ts)):**

```ts
export class OrderPlacementDomainService {
  public placeFromCart(params: PlaceOrderFromCartParams): Result<PlaceOrderFromCartOutcome> {
    if (params.cart.isEmpty()) return Result.fail(CartErrors.EmptyCart);

    const bookMap = new Map(params.catalogBooks.map((book) => [book.id.value, book]));

    // Phase 1: Validate all items & stock before mutating any aggregate
    for (const cartItem of params.cart.items) {
      const book = bookMap.get(cartItem.bookId.value);
      if (!book) return Result.fail(OrderErrors.BookUnavailable(cartItem.bookId.value));

      const stockCheck = book.stock.deduct(cartItem.quantity.value, book.title.value);
      if (stockCheck.isFailure) return Result.fail(stockCheck.error);
    }

    // Phase 2: Deduct stock, snapshot OrderItems, place Order, clear ShoppingCart
    // ...
    params.cart.clear(params.nowUtc);

    return Result.ok({ order: orderResult.value, updatedBooks, clearedCart: params.cart });
  }
}
```

---

### Layer 3: Application (`src/application/<context>/`)

100% pure, framework-free TypeScript (zero `@nestjs/*` imports) orchestrating use cases, validation, persistence, and transactions.

#### Single-Method, Single-Responsibility Use Cases (21 Total)
Every Use Case exposes a single `execute(...)` method, serves **at most one** functional requirement, and carries a verbatim functional-requirement JSDoc header (a separate, redundant traceability layer alongside Domain Entity comments):

| Context | Write Use Cases (use Domain Repositories + `UnitOfWork`) | Read Use Cases (use Application Read Stores) |
| --- | --- | --- |
| **Identity** *(Supporting)* | `RegisterCustomerUseCase`, `LoginUseCase` | `GetUserProfileUseCase` *(uses `UserRepository` by ID)* |
| **Catalog** | `CreateBookUseCase`, `UpdateBookUseCase`, `DeleteBookUseCase` | `BrowseBooksByCategoryUseCase`, `SearchBooksUseCase`, `ListCategoriesUseCase`, `GetBookByIdUseCase` |
| **Cart** | `AddCartItemUseCase`, `UpdateCartItemQuantityUseCase`, `RemoveCartItemUseCase`, `ClearCartUseCase` | `GetCartUseCase` |
| **Ordering** | `PlaceCashOrderUseCase`, `UpdateOrderStatusUseCase` | `GetUserOrderHistoryUseCase`, `GetUserOrderByIdUseCase`, `GetAllOrdersForAdminUseCase`, `GetOrderByIdForAdminUseCase` |

#### CQRS Separation: Domain Repositories vs. Application Read Stores
- **Domain Repositories** (`src/domain/*/repositories/`): Write side—load/save full Aggregates (`save`, `delete`, `findById`) to enforce business invariants.
- **Application Read Stores** (`src/application/*/abstractions/`): Read side—strictly read-only (`CatalogReadStore`, `CartReadStore`, `OrderReadStore`), returning flat, joined, paginated DTOs directly for callers without hydrating Domain Entities.

#### DTO Naming Convention
- **`*Input`** (`src/application/*/dtos/`): Transport-agnostic inbound contract into a Use Case (`PlaceOrderInput`, `SearchBooksInput`).
- **`*Dto`** (`src/application/*/dtos/`): Outbound, JSON-serializable response projection (`OrderDto`, `BookDto`, `ShoppingCartDto`, `UserProfileDto`), omitting sensitive fields like `passwordHash`.
- **`*RequestDto` / `*QueryDto`** (`src/presentation/*/dtos/`): HTTP-boundary classes decorated with `class-validator` / `class-transformer` holding only untrusted client input.

#### Deliberate Architectural Trade-Offs (Documented in [ADR-0001](adr/0001-pure-domain-use-case-orchestration-and-nestjs-facade.md))
1. **DDD Trilemma Verdict — Purity + Performance:**
   - Domain Entities and Domain Services remain 100% pure and synchronous.
   - Narrow DB-consistency or conditional-loading checks that prevent speculative queries (e.g., loading `catalogBooks` only when `status === CANCELLED` in `UpdateOrderStatusUseCase`, short-circuiting empty carts in `PlaceCashOrderUseCase`, or checking email/ISBN uniqueness in `RegisterCustomerUseCase` / `CreateBookUseCase` / `UpdateBookUseCase`) live in the Application layer and are explicitly marked with `// Deliberate Application-layer logic leak (Purity + Performance): ...`.
2. **Write Response Mapping:**
   - `Identity` and `Catalog` write use cases map directly from in-memory Entities via Application mappers (`toUserProfileDto`, `toBookDto`) with zero post-commit DB queries.
   - `Cart` and `Ordering` write use cases perform a post-commit Read Store query to return the full joined DTO in one HTTP round-trip (an acknowledged REST-convenience trade-off over strict command-returns-ID CQRS).

**Example — Write Use Case with Documented Purity + Performance Guard ([`src/application/ordering/use-cases/update-order-status.use-case.ts`](../src/application/ordering/use-cases/update-order-status.use-case.ts)):**

```ts
/**
 * Functional Requirement — Admin Order Management: "The admin can view all orders across all users."
 * (Context-local fulfillment lifecycle transition for managing existing orders.)
 */
export class UpdateOrderStatusUseCase {
  public async execute(input: UpdateOrderStatusInput): Promise<Result<OrderDto>> {
    const orderIdResult = OrderId.create(input.orderId);
    if (orderIdResult.isFailure) return Result.fail(orderIdResult.error);

    const statusResult = OrderStatus.create(input.status);
    if (statusResult.isFailure) return Result.fail(statusResult.error);

    const order = await this.orderRepository.findById(orderIdResult.value);
    if (!order) return Result.fail(OrderErrors.NotFound);

    // Deliberate Application-layer logic leak (Purity + Performance):
    // Conditionally load catalog books only when cancelling an order to avoid
    // speculative database queries on non-cancelling transitions (e.g. CONFIRMED, DELIVERED),
    // while keeping OrderStatusTransitionDomainService 100% pure and synchronous.
    const catalogBooks = statusResult.value.equals(OrderStatus.CANCELLED)
      ? await this.bookRepository.findByIds(order.items.map((item) => item.bookId))
      : [];

    const transitionResult = this.orderStatusTransitionDomainService.transition({
      order,
      nextStatus: statusResult.value,
      catalogBooks,
      nowUtc: this.clock.utcNow(),
    });
    if (transitionResult.isFailure) return Result.fail(transitionResult.error);

    for (const book of transitionResult.value.restockedBooks) {
      await this.bookRepository.save(book);
    }
    await this.orderRepository.save(transitionResult.value.order);
    await this.unitOfWork.saveChangesAsync();

    const updatedDto = await this.orderReadStore.findById(order.id.value);
    return updatedDto ? Result.ok(updatedDto) : Result.fail(OrderErrors.NotFound);
  }
}
```

**Example — Single-Responsibility Read Use Case Bypassing Entities ([`src/application/catalog/use-cases/search-books.use-case.ts`](../src/application/catalog/use-cases/search-books.use-case.ts)):**

```ts
/**
 * Functional Requirement — Search: "Users can search for books by author or book title."
 */
export class SearchBooksUseCase {
  public constructor(private readonly catalogReadStore: CatalogReadStore) {}

  public async execute(input: SearchBooksInput): Promise<Result<PaginatedBooksDto>> {
    const page = input.page && input.page > 0 ? Math.floor(input.page) : 1;
    const limit = input.limit && input.limit > 0 ? Math.min(Math.floor(input.limit), 100) : 20;

    const result = await this.catalogReadStore.searchBooks({
      search: input.search?.trim() || undefined,
      title: input.title?.trim() || undefined,
      author: input.author?.trim() || undefined,
      page,
      limit,
    });
    return Result.ok(result);
  }
}
```

---

### Layer 4: Infrastructure (`src/infrastructure/`)

Concrete adapters implementing Domain and Application `abstract class` contracts:

- **SQLite Engine (`SqliteDatabaseService`):** Uses Node's built-in `node:sqlite` (`DatabaseSync`), enables `PRAGMA foreign_keys = ON`, `PRAGMA busy_timeout = 5000`, and `WAL` mode (for file-backed DBs), and runs idempotent DDL migrations with defense-in-depth `CHECK` (`price_cents > 0`, `stock >= 0`, `payment_method = 'CASH'`, valid `role`/`status` enums) and `UNIQUE` constraints.
- **Atomic Transactions (`SqliteUnitOfWork`):** Maintains a per-request write-operation queue via `AsyncLocalStorage<SqliteWriteOperation[]>`. Repositories do not execute writes immediately—they call `unitOfWork.enqueue(db => ...)`. Calling `unitOfWork.saveChangesAsync()` executes all queued writes across all repositories inside a single `BEGIN IMMEDIATE ... COMMIT` block (with `ROLLBACK` on error).
- **Concrete Repositories (`SqliteUserRepository`, `SqliteBookRepository`, `SqliteShoppingCartRepository`, `SqliteOrderRepository`):** Extend Domain `abstract class` repositories, query SQLite rows, hydrate Entities via `Entity.reconstitute(...)`, and enqueue upserts/deletes into `SqliteUnitOfWork`.
- **Concrete Read Stores (`SqliteCatalogReadStore`, `SqliteCartReadStore`, `SqliteOrderReadStore`):** Extend Application `abstract class` read stores, execute read-optimized SQL queries and joins (`shopping_cart_items JOIN books`, `orders JOIN users`), and map rows directly to outbound DTOs.
- **Utility & Security Services:** `ScryptPasswordHasher` (`node:crypto` `scrypt` + `timingSafeEqual`), `JwtTokenService` (`@nestjs/jwt`), `SystemDateTimeProvider`, `UuidIdGenerator` (`node:crypto` `randomUUID`).
- **Bootstrap Seeding (`SqliteSeederService`):** Seeds default admin/customer accounts and sample books on startup using Domain factories and repositories (skippable via `SEED_DATABASE=false`).

**Example — Atomic `SqliteUnitOfWork` ([`src/infrastructure/persistence/sqlite/sqlite-unit-of-work.ts`](../src/infrastructure/persistence/sqlite/sqlite-unit-of-work.ts)):**

```ts
@Injectable()
export class SqliteUnitOfWork extends UnitOfWork {
  private readonly storage = new AsyncLocalStorage<SqliteWriteOperation[]>();

  public enqueue(operation: SqliteWriteOperation): void {
    const queue = this.storage.getStore() ?? this.fallbackQueue;
    queue.push(operation);
  }

  public async saveChangesAsync(): Promise<void> {
    const queue = this.storage.getStore() ?? this.fallbackQueue;
    if (queue.length === 0) return;

    const operations = queue.splice(0, queue.length);
    const db = this.database.connection;

    db.exec('BEGIN IMMEDIATE');
    try {
      for (const operation of operations) operation(db);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}
```

**Example — Repository Hydration via `reconstitute` & Enqueued Writes ([`src/infrastructure/persistence/sqlite/repositories/sqlite-shopping-cart.repository.ts`](../src/infrastructure/persistence/sqlite/repositories/sqlite-shopping-cart.repository.ts)):**

```ts
@Injectable()
export class SqliteShoppingCartRepository extends ShoppingCartRepository {
  public async findByUserId(userId: UserId): Promise<ShoppingCart | null> {
    const cartRow = this.database.connection
      .prepare('SELECT id, user_id, updated_at_utc FROM shopping_carts WHERE user_id = ?')
      .get(userId.value) as CartRow | undefined;
    if (!cartRow) return null;

    const itemRows = this.database.connection
      .prepare('SELECT book_id, quantity FROM shopping_cart_items WHERE cart_id = ?')
      .all(cartRow.id) as unknown as CartItemRow[];

    return ShoppingCart.reconstitute({
      id: CartId.fromTrusted(cartRow.id),
      userId: UserId.fromTrusted(cartRow.user_id),
      items: itemRows.map((r) =>
        CartItem.create(BookId.fromTrusted(r.book_id), CartItemQuantity.fromTrusted(r.quantity)),
      ),
      updatedAtUtc: new Date(cartRow.updated_at_utc),
    });
  }

  public async save(cart: ShoppingCart): Promise<void> {
    const itemsSnapshot = cart.items.map((i) => ({ bookId: i.bookId.value, quantity: i.quantity.value }));
    this.unitOfWork.enqueue((db) => {
      db.prepare(
        `INSERT INTO shopping_carts (id, user_id, updated_at_utc) VALUES (?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET updated_at_utc = excluded.updated_at_utc`,
      ).run(cart.id.value, cart.userId.value, cart.updatedAtUtc.toISOString());
      db.prepare('DELETE FROM shopping_cart_items WHERE cart_id = ?').run(cart.id.value);
      const insert = db.prepare(
        'INSERT INTO shopping_cart_items (cart_id, book_id, quantity) VALUES (?, ?, ?)',
      );
      for (const item of itemsSnapshot) insert.run(cart.id.value, item.bookId, item.quantity);
    });
  }
}
```

---

### Layer 5: Presentation (`src/presentation/`)

Thin HTTP adapter layer built with NestJS:

- **Controllers (`AuthController`, `BooksController`, `AdminBooksController`, `CartController`, `OrdersController`, `AdminOrdersController`):** Parse HTTP params/query/body, delegate to the module's NestJS Facade Service, and unwrap `Result<T>` via `unwrapResultOrThrow`.
- **NestJS Module Facade Services (`AuthService`, `CatalogService`, `CartService`, `OrdersService`):** Thin `@Injectable()` providers preserving idiomatic NestJS ergonomics (`Controller -> Service`). They import **Application Use Cases only**—never Domain Services, repositories, or `UnitOfWork`.
- **Validation & Error Mapping:** Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) validates `*RequestDto`/`*QueryDto` inputs; `result-http.mapper.ts` maps `DomainErrorType` to HTTP status codes (`Validation -> 400`, `Unauthorized -> 401`, `Forbidden -> 403`, `NotFound -> 404`, `Conflict -> 409`, `BusinessRule -> 422`).
- **Auth & Request Context:** `JwtAuthGuard` verifies Bearer JWTs via `TokenService`, `RolesGuard` enforces `@Roles('ADMIN')` from the signed token payload, `@CurrentUser()` extracts the authenticated payload, and `UnitOfWorkMiddleware` wraps every HTTP request in `sqliteUnitOfWork.runInContext(...)`.

**Example — NestJS Module Facade Service Importing Application Use Cases Only ([`src/presentation/ordering/orders.service.ts`](../src/presentation/ordering/orders.service.ts)):**

```ts
@Injectable()
export class OrdersService {
  public constructor(
    private readonly placeCashOrderUseCase: PlaceCashOrderUseCase,
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase,
    private readonly getUserOrderHistoryUseCase: GetUserOrderHistoryUseCase,
    private readonly getUserOrderByIdUseCase: GetUserOrderByIdUseCase,
    private readonly getAllOrdersForAdminUseCase: GetAllOrdersForAdminUseCase,
    private readonly getOrderByIdForAdminUseCase: GetOrderByIdForAdminUseCase,
  ) {}

  public placeCashOrder(input: PlaceOrderInput): Promise<Result<OrderDto>> {
    return this.placeCashOrderUseCase.execute(input);
  }
  // ...remaining delegations
}
```

**Example — Translating `Result<T>` / `DomainError` to HTTP Status Codes ([`src/presentation/common/result-http.mapper.ts`](../src/presentation/common/result-http.mapper.ts)):**

```ts
export function domainErrorToHttpException(error: DomainError): HttpException {
  const payload = { code: error.code, message: error.message };
  switch (error.type) {
    case 'Validation':   return new BadRequestException(payload);          // 400
    case 'Unauthorized': return new UnauthorizedException(payload);        // 401
    case 'Forbidden':    return new ForbiddenException(payload);           // 403
    case 'NotFound':     return new NotFoundException(payload);            // 404
    case 'Conflict':     return new ConflictException(payload);            // 409
    case 'BusinessRule': return new UnprocessableEntityException(payload); // 422
  }
}
```

---

### Layer 6: Composition Root (`src/modules/`, `src/app.module.ts`, `src/main.ts`)

- `SharedInfrastructureModule` (`@Global`), `IdentityModule` (`@Global`), `CatalogModule`, `CartModule`, `OrderingModule`, and `AppModule`.
- The **only** NestJS layer that imports both concrete Infrastructure classes and pure Domain Services / Application Use Cases, binding `abstract class` contracts with `useClass`/`useExisting` and instantiating pure classes with `useFactory` + `inject`.

**Example — Wiring Pure Domain Services & Use Cases in a NestJS `@Module` ([`src/modules/ordering.module.ts`](../src/modules/ordering.module.ts)):**

```ts
@Module({
  imports: [CatalogModule, CartModule],
  controllers: [OrdersController, AdminOrdersController],
  providers: [
    OrdersService,
    { provide: OrderRepository, useClass: SqliteOrderRepository },
    { provide: OrderReadStore, useClass: SqliteOrderReadStore },
    {
      provide: OrderPlacementDomainService,
      useFactory: () => new OrderPlacementDomainService(),
    },
    {
      provide: PlaceCashOrderUseCase,
      useFactory: (
        orderRepo: OrderRepository,
        cartRepo: ShoppingCartRepository,
        bookRepo: BookRepository,
        orderReadStore: OrderReadStore,
        placementService: OrderPlacementDomainService,
        uow: UnitOfWork,
        clock: DateTimeProvider,
        idGen: IdGenerator,
      ) =>
        new PlaceCashOrderUseCase(
          orderRepo, cartRepo, bookRepo, orderReadStore, placementService, uow, clock, idGen,
        ),
      inject: [
        OrderRepository, ShoppingCartRepository, BookRepository, OrderReadStore,
        OrderPlacementDomainService, UnitOfWork, DateTimeProvider, IdGenerator,
      ],
    },
  ],
})
export class OrderingModule {}
```

---

## 4. End-to-End Flow Example (`POST /api/orders`)

```mermaid
sequenceDiagram
  participant Client
  participant Middleware as UnitOfWorkMiddleware
  participant Guard as JwtAuthGuard
  participant Ctrl as OrdersController
  participant Facade as OrdersService (Facade)
  participant UC as PlaceCashOrderUseCase
  participant DS as OrderPlacementDomainService
  participant Repos as SQLite Repositories
  participant UoW as SqliteUnitOfWork

  Client->>Middleware: POST /api/orders (Bearer JWT)
  Middleware->>UoW: runInContext([])
  Middleware->>Guard: verify JWT
  Guard->>Ctrl: user + validated PlaceOrderRequestDto
  Ctrl->>Facade: placeCashOrder(PlaceOrderInput)
  Facade->>UC: execute(input)
  UC->>Repos: findByUserId(cart) & findByIds(books)
  UC->>DS: placeFromCart(orderId, cart, books, CASH, address, nowUtc)
  Note over DS: 1. Validate all items & stock (no mutation)<br/>2. Deduct stock, create Order, clear Cart
  DS-->>UC: Result.ok({ order, updatedBooks, clearedCart })
  UC->>Repos: save(books), save(order), save(clearedCart)
  Repos->>UoW: enqueue(SQL writes)
  UC->>UoW: saveChangesAsync()
  Note over UoW: BEGIN IMMEDIATE -> run all writes -> COMMIT (or ROLLBACK)
  UC->>Repos: orderReadStore.findById(order.id)
  UC-->>Ctrl: Result.ok(OrderDto)
  Ctrl-->>Client: 201 Created (OrderDto JSON)
```

---

## 5. End-to-End HTTP Walkthrough (`curl`)

With the server running (`npm run start:dev` on `http://localhost:3000/api`):

```bash
# 1. Browse categories & books by category (public)
curl http://localhost:3000/api/books/categories
curl "http://localhost:3000/api/books?category=science-fiction"

# 2. Search books by title or author (public)
curl "http://localhost:3000/api/books/search?search=Austen"
curl "http://localhost:3000/api/books/search?title=Dune"

# 3. Log in as the seeded customer and capture JWT
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"reader@bookstore.local","password":"Reader123!"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken)")

# 4. Add a book to the shopping cart (replace <BOOK_ID> with an ID from step 1)
curl -X POST http://localhost:3000/api/cart/items \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"bookId":"<BOOK_ID>","quantity":2}'

# 5. Attempting a non-cash payment is rejected with 422 Unprocessable Entity
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"shippingAddress":"42 Reading Street, Booktown","paymentMethod":"CREDIT_CARD"}'
# -> 422 {"code":"Order.UnsupportedPaymentMethod","message":"Only cash payments (CASH) are supported..."}

# 6. Place a cash-only order (deducts stock and clears cart atomically)
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"shippingAddress":"42 Reading Street, Booktown","paymentMethod":"CASH"}'
# -> 201 {"id":"...","status":"PENDING","paymentMethod":"CASH","totalAmount":37.98,"items":[...]}

# 7. View customer order history
curl http://localhost:3000/api/orders \
  -H "Authorization: Bearer $TOKEN"

# 8. Admin login & cross-user order management
ADMIN_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@bookstore.local","password":"Admin123!"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken)")

curl http://localhost:3000/api/admin/orders \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 6. Testing Strategy

1. **Pure Domain Unit Tests (`*.entity.spec.ts`, `*.domain-service.spec.ts`):** Synchronous, deterministic, zero mocks—testing invariants, value-object immutability, registry-based partial updates, stock deduction, cash-only enforcement, and status transitions.
2. **Targeted Application Unit Tests (`update-order-status.use-case.spec.ts`):** Verifies intentional Application-layer orchestration behavior (such as confirming `BookRepository.findByIds` is *skipped* on `CONFIRMED` transitions and *invoked* on `CANCELLED`).
3. **Full HTTP + In-Memory SQLite E2E Tests (`test/bookstore.e2e-spec.ts`):** Boots the real `AppModule` against `DATABASE_PATH=:memory:` with zero mocks, verifying all 7 functional requirements, RBAC guards, input validation, and SQLite persistence end-to-end.

---

## 7. Portability & Transferability Note (Supabase Edge Functions / Deno Runtime)

> **Important Note:** Not every pattern in this NestJS + Node.js + SQLite implementation transfers 1:1 to **Supabase Edge Functions running on Deno**. Because the Application Core (`Shared`, `Domain`, `Application`) is strictly decoupled from NestJS and SQLite, the core transfers cleanly, while the outer circles (`Infrastructure`, `Presentation`, `Modules`) require deliberate adaptation.

### What Transfers Directly (Nearly 100% Portable)
- **`src/shared/`**: Pure TypeScript with zero Node or NestJS dependencies—transfers verbatim.
- **`src/domain/`**: Entities, Value Objects, Domain Error Catalogues, pure synchronous Domain Services, and `abstract class` Repository contracts—transfers verbatim.
- **`src/application/`**: Single-method, single-responsibility Use Cases, Input/Output DTOs, mappers, and Read Store/Port contracts—transfers verbatim.
- *(Minor Deno TypeScript adjustment: Deno ESM imports typically require explicit `.ts` file extensions or `deno.json` import-map aliases, and barrel re-exports may use `export type` under `verbatimModuleSyntax`.)*

### What Requires Adaptation in `Infrastructure`
- **Database Driver & Transactions (`SqliteDatabaseService` & `SqliteUnitOfWork`):**
  - `node:sqlite` does not exist in Supabase/Postgres. You will swap to Postgres (`postgres.js` / `pg` or Supabase client).
  - **Crucial Supabase caveat on `UnitOfWork`:** The Supabase JS client (`@supabase/supabase-js` over PostgREST HTTP) does **not** support multi-statement interactive `BEGIN ... COMMIT` transactions across separate `.from(...)` calls. To preserve atomic multi-aggregate commits (e.g., `PlaceCashOrderUseCase` updating `books` + inserting `orders`/`order_items` + clearing `shopping_cart_items`), you must either:
    1. Connect directly to Supabase Postgres from the Edge Function (e.g., via `postgres.js` over the transaction pooler) and pass a request-scoped transaction client (`tx`) into repositories inside a `PostgresUnitOfWork`, **or**
    2. Keep domain validation in TypeScript and persist the final mutation batch via a thin Postgres RPC function (`CREATE FUNCTION ...`) acting purely as an atomic persistence wrapper (without duplicating DDD business logic in PL/pgSQL).
- **Concurrency & Request Isolation (`AsyncLocalStorage`):**
  - Instead of NestJS singleton repositories + `AsyncLocalStorage` middleware, each Edge Function invocation (`Deno.serve(async (req) => ...)`) is naturally per-request—so instantiating repositories and a `UnitOfWork` per request inside a lightweight factory function is simpler and avoids ambient `AsyncLocalStorage` state altogether.
- **Cryptography & Auth (`ScryptPasswordHasher`, `JwtTokenService`):**
  - Replace Node `node:crypto` `scrypt` / `@nestjs/jwt` with **Supabase Auth** (recommended—eliminates maintaining your own password hashing and JWT signing completely) or Web Crypto API (`crypto.subtle`) / `jose` in Deno.

### What Does **Not** Transfer (NestJS-Specific Outer Layers)
- **`src/modules/` (NestJS `@Module` DI Container):** Edge Functions are stateless, cold-start-sensitive functions—bootstrapping a full NestJS DI container and `reflect-metadata` adds cold-start latency and unnecessary weight. Replace NestJS modules with a **plain TypeScript composition-root factory** (e.g., `createPlaceCashOrderUseCase(tx)`).
- **`src/presentation/` (Controllers, `@UseGuards`, `@Roles`, NestJS Module Facade Services, `class-validator`):**
  - Replace NestJS Controllers + Guards + Middleware with **Deno `Deno.serve`** or a lightweight Edge router like **Hono** (e.g., one Edge Function per context or route group).
  - Replace `class-validator` / `class-transformer` (which rely on experimental TS decorators + `reflect-metadata`) with **Zod** or **Valibot** schemas for HTTP request validation.
  - Drop NestJS Module Facade Services (`OrdersService`, `CatalogService`): Edge route handlers can call the single-method Application Use Cases (`placeCashOrderUseCase.execute(...)`) directly, keeping `result-http.mapper.ts` adapted to return standard Web `Response` objects (`new Response(JSON.stringify(...), { status })`).

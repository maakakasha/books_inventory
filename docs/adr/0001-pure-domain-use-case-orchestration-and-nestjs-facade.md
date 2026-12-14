# ADR-0001: Pure & Performant Domain Models, Application Use Cases, and NestJS Module Facades

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

When combining Clean Architecture and tactical Domain-Driven Design (DDD) with NestJS, two recurring design tensions appear:

1. **The DDD Trilemma (Purity vs. Completeness vs. Performance):**
   Some workflows involve repository lookups that are intertwined with business rules (for example, conditionally loading catalog books to restock only when an order transitions to `CANCELLED`, or checking ISBN/email uniqueness before creation).
   - Pre-loading everything unconditionally preserves purity and completeness but causes speculative database queries on paths that do not need them.
   - Injecting repositories into Domain Services preserves completeness and performance but turns the Domain layer into async I/O orchestration.
   - Handling narrow DB consistency/conditional-load checks in the Application layer preserves **Domain Purity** and **Performance**, at the cost of a small, localized leak of business logic.

2. **Idiomatic NestJS Ergonomics vs. Single-Method Use Cases:**
   NestJS naturally encourages `Controller -> @Injectable() Module Service` wiring, while Clean Architecture benefits from granular, single-method, framework-free Use Case classes (`<Action>UseCase.execute(...)`) and strict separation of Infrastructure adapters from Application orchestration.

## Decision

We adopt the following architectural verdicts:

### 1. Prioritize Domain Purity + Performance (Documented Application Leaks Allowed)
- **Domain models stay 100% pure and synchronous:** Entities, Value Objects, and Domain Services perform zero I/O and never call repositories or `IUnitOfWork`.
- **Prefer splitting use cases by business intent first:** Avoid generic multi-intent methods (e.g., prefer `ConfirmOrderUseCase` and `CancelOrderUseCase` over a catch-all `updateOrderStatus`) so conditional repository loading is eliminated where possible.
- **Allow narrow, explicitly commented consistency/performance checks in Application:** When database plumbing, uniqueness checks, or avoiding speculative queries requires a conditional check in an Application Use Case, keep it in Application and mark it explicitly with an inline comment explaining the deliberate leak (for example: `// Deliberate Application-layer logic leak (Purity + Performance): only load catalog books when cancelling.`).

### 2. Strict Layer Ownership & Call Chain
When adopting single-method Use Cases with idiomatic NestJS facades, dependencies flow strictly as follows:

```text
NestJS Controller
  └─► NestJS Module Service (thin @Injectable() facade, e.g. OrdersService)
        └─► Application Use Cases (pure TS, single-method, e.g. PlaceCashOrderUseCase)
              ├─► Abstract Repositories + IUnitOfWork (DB plumbing + documented consistency checks)
              └─► Pure Domain Services + Entities / VOs (100% sync, zero I/O)
```

- **Domain Layer (`src/domain/`):** Entities, Value Objects, pure synchronous Domain Services, and repository contracts. Multi-aggregate invariants are coordinated explicitly via pure Domain Services inside a single atomic `UnitOfWork` transaction (rather than in-process or distributed domain events, avoiding crash-window data loss, hidden control flow, and broker overhead). Prefer `abstract class` repository contracts (or interfaces) so NestJS can use them directly as runtime DI tokens without extra `Symbol` registries. Zero NestJS or database imports.
- **Application Layer (`src/application/`):** Single-method, framework-free Use Case classes (`execute(...)`) receiving repository contracts, `IUnitOfWork`, and Domain Services via constructor injection.
- **Infrastructure Layer (`src/infrastructure/`):** Concrete repository implementations (`Sqlite*Repository extends *Repository`), `SqliteUnitOfWork`, read stores, and external adapters. Concrete persistence implementations **never** live in the Application layer.
- **Presentation & Composition Root (`src/presentation/`, `src/modules/`):**
  - A cohesive **NestJS Module Service (Facade)** (`@Injectable()`) may sit in front of a module's Use Cases to preserve idiomatic NestJS ergonomics for controllers and cross-module callers.
  - **The NestJS Module Service imports Application Use Cases only** — never Domain Services, repositories, or `IUnitOfWork`.
  - Avoid redundant 1-to-1 pass-through NestJS services that wrap only a single use case.
  - The **NestJS `@Module`** is the Composition Root and is the only NestJS layer that imports Domain Services and concrete Infrastructure repositories, wiring them together via `useClass` and `useFactory`.

### 3. Single-Responsibility & Requirement-Traceable Use Cases
- **One functional requirement / user goal per Use Case:** Every Application Use Case (both writes and reads) must be single-responsible and map to **at most one** functional requirement — never bundle two distinct functional requirements into a hybrid use case (for example, split `BrowseBooksByCategoryUseCase` and `SearchBooksUseCase` rather than combining them into `BrowseOrSearchBooksUseCase`).
- **Verbatim functional-requirement header on every Use Case:** As an intentional, redundant traceability measure alongside Domain Entity method comments, place a JSDoc comment quoting the **exact verbatim functional requirement** (without paraphrasing) above every Application Use Case class, preserving bounded-context isolation (supporting-subdomain use cases describe their own context responsibility without citing downstream requirements).

## Consequences

### Positive
- Domain unit tests remain fast, deterministic, synchronous, and mock-free.
- No speculative/wasted database queries are forced by strict purity.
- Every intentional Application-layer consistency check is visible and auditable via inline comments.
- Controllers retain natural NestJS service injection while core business orchestration stays completely decoupled from NestJS.
- Using `abstract class` repository contracts reduces `Symbol` DI token boilerplate.

### Trade-offs
- Disciplined code review is required so documented Application-layer leaks remain limited to genuine DB consistency/performance concerns and do not turn into anemic domain models.
- Maintaining a NestJS facade service adds one thin delegation layer per module (acceptable as a cohesive facade across multiple use cases, discouraged for 1-to-1 wrappers).

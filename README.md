# Stagecraft - Event Ticket Booking System

A full-stack, transactional Event Ticket Booking System built for the **Incubyte TDD Kata** using **Test-Driven Development (RED → GREEN → REFACTOR)**, **PostgreSQL + Prisma ORM**, **Node.js / Express / TypeScript**, and **React / TypeScript / Tailwind CSS**.

---

## Project Overview

**Stagecraft** is an editorial-style event discovery and ticket reservation platform designed around real-world concurrency safety, relational data integrity, and clean separation of concerns.

- **Public Discovery**: Browse upcoming events ordered chronologically, search across titles/venues/event codes, and filter by category, date range, price range, and sort order with server-side pagination.
- **Transactional Ticket Booking**: Authenticated users can reserve single or multiple tickets using an atomic PostgreSQL conditional `UPDATE` inside a transaction that prevents overselling even under parallel contention.
- **Immutable Price History & Soft Deletion**: Bookings store `unitPriceAtBooking` and exact `Prisma.Decimal` totals (`totalPrice`) at booking time. Admins can soft-delete events (`deletedAt`) without breaking historical user booking records.
- **Safe Pre-Event Cancellation**: Booking owners can cancel confirmed bookings prior to `startAt`; row-level `FOR UPDATE` locks guarantee seats are restored to `availableSeats` exactly once.
- **Role-Based Admin Console**: Administrators can create, edit, soft-delete, and atomically add seats (`totalSeats` + `availableSeats`) to events.

---

## Screenshots

### Event Discovery Homepage

![Event Discovery Homepage](docs/screenshots/home-discovery.png)

### Event Details & Live Capacity

![Event Details](docs/screenshots/event-details.png)

### Interactive Ticket Booking Dialog

![Booking Dialog](docs/screenshots/booking-dialog.png)

### Booking History & Cancellation

![My Bookings](docs/screenshots/my-bookings.png)

### Administrator Inventory Console

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

---

## Technology Stack

| Layer            | Technologies                                                                                                                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**     | React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, TanStack Query, Axios, React Hook Form, Zod, Lucide React, Framer Motion                                                   |
| **Backend**      | Node.js, TypeScript, Express.js, Prisma ORM, PostgreSQL 16, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`, `cookie-parser`, Swagger UI (`swagger-ui-express`) |
| **Testing**      | Vitest, Supertest, isolated PostgreSQL test database, React Testing Library, `@testing-library/user-event`, Playwright                                                                    |
| **Tooling & CI** | Docker Compose, npm workspaces, ESLint, Prettier, GitHub Actions                                                                                                                          |

---

## Architecture

```mermaid
flowchart LR
    Browser["React + Vite Client (localhost:5174)"]
    API["Express REST API (localhost:4000)"]
    Auth["JWT + HTTP-only Cookie Middleware"]
    Services["Domain Services & Zod Validators"]
    Repo["Prisma Repositories & Raw SQL Locks"]
    DB[("PostgreSQL 16 (5433 dev / 5434 test)")]

    Browser -->|"HTTP + Credentials (/api/*)"| API
    API --> Auth
    Auth --> Services
    Services --> Repo
    Repo -->|"Transactions / CHECK Constraints"| DB
```

- **Controllers (`apps/api/src/controllers`)**: Thin HTTP adapters that parse validated inputs and format consistent `{ success, message, data }` responses.
- **Services (`apps/api/src/services`)**: Business rules (seat preservation on updates, backdating guards with confirmed bookings, case-insensitive event code uniqueness, decimal pricing).
- **Repositories (`apps/api/src/repositories`)**: Prisma queries and atomic PostgreSQL transactions (`UPDATE ... WHERE available_seats >= tickets ... RETURNING`, `SELECT ... FOR UPDATE`).

---

## Project Folder Structure

```text
event-ticket-booking/
├── .github/workflows/ci.yml        # Lint, format check, build, API + Web CI
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── migrations/         # Real Prisma SQL migrations + CHECK constraints
│   │   │   ├── schema.prisma       # User, Event, Booking models & indexes
│   │   │   └── seed.ts             # Idempotent admin, demo user & events seed
│   │   ├── src/
│   │   │   ├── config/             # Startup env validation, Prisma client, OpenAPI spec
│   │   │   ├── controllers/        # Auth, Event, Booking HTTP handlers
│   │   │   ├── errors/             # Typed AppError
│   │   │   ├── middleware/         # JWT auth, role guard, rate limiter, error handler
│   │   │   ├── repositories/       # DB access & atomic PostgreSQL transactions
│   │   │   ├── routes/             # Express routers
│   │   │   ├── services/           # Business logic
│   │   │   ├── types/              # Express Request user augmentation
│   │   │   ├── utils/              # Response envelope & JWT/cookie helpers
│   │   │   ├── validators/         # Zod request & query schemas
│   │   │   ├── app.ts              # Express app factory
│   │   │   └── server.ts           # HTTP server & graceful shutdown
│   │   └── tests/
│   │       ├── helpers/            # Test DB setup & reset helpers
│   │       ├── integration/        # Supertest + PostgreSQL integration & concurrency tests
│   │       └── unit/               # Validator unit tests
│   └── web/
│       ├── src/
│       │   ├── components/         # Navbar, EventCard, BookingDialog, SearchFilterBar, etc.
│       │   ├── context/            # AuthContext (session hydration via /api/auth/me)
│       │   ├── layouts/            # MainLayout
│       │   ├── pages/              # Home, EventDetails, Login, Register, MyBookings, Admin
│       │   ├── routes/             # AppRoutes
│       │   ├── services/           # Typed Axios API modules
│       │   ├── styles/             # Tailwind v4 editorial theme tokens
│       │   ├── types/              # Frontend TypeScript API contracts
│       │   └── utils/              # Currency, date & exact decimal paise math
│       └── tests/
│           ├── e2e/                # Playwright end-to-end user & admin journeys
│           └── unit/               # React Testing Library component & form tests
├── docs/
│   ├── api/                        # OpenAPI JSON & API overview
│   ├── database/                   # ER diagram & constraints reference
│   └── screenshots/                # Live application screenshots
├── prompts/                        # Verbatim Antigravity JSONL session transcript
├── docker-compose.yml              # PostgreSQL dev (5433) + test (5434) services
├── .env.example
└── package.json                    # npm workspaces root scripts
```

---

## Database Schema, Relationships & Constraints

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places"
    EVENTS ||--o{ BOOKINGS : "receives"

    USERS {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role "USER | ADMIN"
        timestamptz created_at
        timestamptz updated_at
    }

    EVENTS {
        uuid id PK
        string event_code UK
        string name
        string description
        string venue
        string image_url
        enum category "CONCERT | CONFERENCE | SPORTS | THEATRE | OTHER"
        timestamptz start_at
        timestamptz end_at
        decimal ticket_price "DECIMAL(10,2)"
        int total_seats
        int available_seats
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    BOOKINGS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        int tickets
        decimal unit_price_at_booking "DECIMAL(10,2)"
        decimal total_price "DECIMAL(12,2)"
        enum status "CONFIRMED | CANCELLED"
        timestamptz booked_at
        timestamptz cancelled_at
        timestamptz created_at
        timestamptz updated_at
    }
```

### Enforced PostgreSQL Constraints & Indexes

Defined in [migration.sql](apps/api/prisma/migrations/20261213020024_init/migration.sql):

- **Case-insensitive unique indexes**:
  - `users_email_lower_key` on `LOWER("email")`
  - `events_event_code_lower_key` on `LOWER("event_code")`
- **Event `CHECK` constraints**:
  - `ticket_price >= 0`
  - `total_seats >= 0`
  - `available_seats >= 0`
  - `available_seats <= total_seats`
  - `end_at IS NULL OR end_at > start_at`
- **Booking `CHECK` constraints**:
  - `tickets >= 1`
  - `unit_price_at_booking >= 0`
  - `total_price >= 0`
- **Relationships**: `bookings.user_id` and `bookings.event_id` use `ON DELETE RESTRICT` so booking history can never be silently cascade-deleted. Events use soft deletion via `deleted_at`.
- **Query Indexes**: Indexes on `users.email`, `events.event_code`, `events.category`, `events.start_at`, `events.venue`, `events.ticket_price`, `events(deleted_at, start_at)`, `bookings.user_id`, `bookings.event_id`, `bookings.status`, `bookings.booked_at`, and `bookings(user_id, booked_at)`.

---

## Authentication Flow & Security

1. **Registration (`POST /api/auth/register`)**: Normalizes email (`trim().toLowerCase()`), validates password strength, hashes with `bcryptjs` (cost 12), and hardcodes `role: USER` on the server (ignoring any client-supplied role).
2. **Login (`POST /api/auth/login`)**: Verifies password hash, signs a JWT (`JWT_SECRET`, `JWT_EXPIRES_IN`), and sets an **`HttpOnly`, `SameSite=Lax`** cookie (`secure: true` in production). The token is also returned in JSON for non-browser API clients.
3. **Middleware (`authenticate`, `requireRole`)**: Extracts the JWT from `Authorization: Bearer <token>` or the `token` cookie, verifies signature/expiry (`401` on missing/invalid/expired tokens), and enforces role permissions (`403` when a `USER` accesses `ADMIN` routes).
4. **Browser Session**: The React frontend never persists JWTs in `localStorage`; session state hydrates via `GET /api/auth/me` using credentials cookies.
5. **Hardening**: `helmet()` security headers, strict `CORS` (`origin: CLIENT_URL`, `credentials: true`), `express-rate-limit` on `/api/auth/register` and `/api/auth/login`, and centralized error handling that never exposes stack traces or database errors.

---

## Transactional Concurrency Design

### Booking Transaction (`POST /api/events/:id/book`)

Inside `prisma.$transaction`:

1. Executes an atomic conditional `UPDATE` directly in PostgreSQL:
   ```sql
   UPDATE "events"
   SET "available_seats" = "available_seats" - $1,
       "updated_at" = NOW()
   WHERE "id" = $2::uuid
     AND "available_seats" >= $1
     AND "start_at" > CURRENT_TIMESTAMP
     AND "deleted_at" IS NULL
   RETURNING "ticket_price" AS "ticketPrice", "available_seats" AS "availableSeats";
   ```
2. Because PostgreSQL acquires a row-level write lock during `UPDATE`, concurrent transactions serialize cleanly on the event row, so no overselling is possible.
3. If `0` rows match, the service inspects the event inside the transaction to return `404 EVENT_NOT_FOUND`, `409 EVENT_ALREADY_STARTED`, or `409 INSUFFICIENT_SEATS`.
4. `totalPrice` is computed with `Prisma.Decimal.mul(tickets)` and persisted with `unitPriceAtBooking` in the same transaction; any insertion failure rolls back the seat deduction automatically.

### Cancellation Transaction (`POST /api/bookings/:id/cancel`)

Inside `prisma.$transaction`:

1. Acquires a pessimistic lock on the booking row: `SELECT ... FROM "bookings" WHERE "id" = $1::uuid FOR UPDATE`.
2. Verifies ownership (`booking.userId === req.user.id`, else `403`) and ensures `status !== 'CANCELLED'` (else `409 BOOKING_ALREADY_CANCELLED`). Simultaneous cancel requests block on `FOR UPDATE`, ensuring only the first succeeds and seats are never restored twice.
3. Locks the associated event (`FOR UPDATE`), verifies `start_at > now` (else `409 EVENT_ALREADY_STARTED`), marks `status = 'CANCELLED'` with `cancelledAt`, and increments `available_seats` by `booking.tickets`.

---

## API Endpoints & Examples

Full interactive Swagger UI is available at `http://localhost:4000/api/docs` (and OpenAPI 3.0.3 JSON at [`docs/api/openapi.json`](docs/api/openapi.json)).

| Method   | Endpoint                    | Auth       | Purpose                                        |
| -------- | --------------------------- | ---------- | ---------------------------------------------- |
| `POST`   | `/api/auth/register`        | Public     | Register a `USER` account                      |
| `POST`   | `/api/auth/login`           | Public     | Authenticate user                              |
| `POST`   | `/api/auth/logout`          | Public     | Clear session cookie                           |
| `GET`    | `/api/auth/me`              | User/Admin | Get current authenticated user                 |
| `GET`    | `/api/events`               | Public     | List upcoming active events                    |
| `GET`    | `/api/events/search`        | Public     | Search/filter/sort/paginate events             |
| `GET`    | `/api/events/:id`           | Public     | Event details                                  |
| `POST`   | `/api/events`               | Admin      | Create event                                   |
| `PUT`    | `/api/events/:id`           | Admin      | Update event (preserves booked seats)          |
| `DELETE` | `/api/events/:id`           | Admin      | Soft-delete event                              |
| `POST`   | `/api/events/:id/add-seats` | Admin      | Atomically add `totalSeats` & `availableSeats` |
| `POST`   | `/api/events/:id/book`      | User/Admin | Transactionally book tickets                   |
| `GET`    | `/api/bookings/me`          | User/Admin | View personal booking history                  |
| `POST`   | `/api/bookings/:id/cancel`  | Owner      | Cancel booking & restore seats                 |

### Example: Book Tickets (`POST /api/events/:id/book`)

Request:

```json
{
  "tickets": 2
}
```

Success Response (`201 Created`):

```json
{
  "success": true,
  "message": "Booking confirmed successfully",
  "data": {
    "booking": {
      "id": "5b6c1e88-3f24-4a20-8d91-1f8e7d6c5a4b",
      "userId": "c2f8a1b0-...",
      "eventId": "28e2300a-...",
      "tickets": 2,
      "unitPriceAtBooking": "2499.00",
      "totalPrice": "4998.00",
      "status": "CONFIRMED",
      "bookedAt": "2026-12-13T08:30:00.000Z",
      "cancelledAt": null
    }
  }
}
```

Insufficient Availability Error (`409 Conflict`):

```json
{
  "success": false,
  "message": "Only 1 seat(s) remaining",
  "code": "INSUFFICIENT_SEATS"
}
```

---

## Local Setup & Run Instructions

### Prerequisites

- **Node.js** `>= 20` (tested on `v24.11.0`) and **npm** `>= 10`
- **Docker** & **Docker Compose** (for local dev and test PostgreSQL 16 instances)
- **Google Chrome** or Playwright Chromium (for E2E tests)

### Environment Variables

Copy `.env.example` to `.env` in the repository root and to `apps/api/.env` (plus `apps/api/.env.test` pointing `DATABASE_URL` to port `5434` for tests). See [`.env.example`](.env.example):

```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=event_booking
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/event_booking?schema=public
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5434/event_booking_test?schema=public
PORT=4000
NODE_ENV=development
CLIENT_URL=http://localhost:5174
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@stagecraft.events
ADMIN_PASSWORD=ChangeMeAdmin!2026
VITE_API_URL=http://localhost:4000/api
```

### Step-by-Step Local Startup

Run all commands below from the **repository root** (`event-ticket-booking/`):

```bash
# 1. Start PostgreSQL dev (port 5433) and test (port 5434) containers
docker compose up -d

# 2. Install dependencies for all workspaces
npm install

# 3. Generate Prisma Client & apply migrations to the dev database
npm run db:generate
npm run db:migrate

# 4. Seed the dev database (Admin user, demo Member user, and 6 events)
npm run db:seed

# 5. Start both API (http://localhost:4000) and Web (http://localhost:5174)
npm run dev
```

To run services individually from the repository root:

- **Backend only**: `npm run dev:api`
- **Frontend only**: `npm run dev:web`

### Admin & Demo Development Accounts

Seeded by `apps/api/prisma/seed.ts` (development/demo only):

- **Admin Account**: `admin@stagecraft.events` / `ChangeMeAdmin!2026` (or `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`)
- **Member Account**: `member@stagecraft.events` / `Member@2026`

---

## Database Migrations & Test Database Setup

Before running backend integration/concurrency tests for the first time (or after recreating the `postgres_test` tmpfs container), deploy migrations to the isolated test database (`localhost:5434`):

```bash
# From apps/api (PowerShell)
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5434/event_booking_test?schema=public"
npx prisma migrate deploy
```

```bash
# From apps/api (macOS / Linux bash)
DATABASE_URL="postgresql://postgres:postgres@localhost:5434/event_booking_test?schema=public" npx prisma migrate deploy
```

For production deployments, run `npm run db:migrate:deploy` from the repository root.

---

## Test Commands & Actual Test Report

### Test & Quality Commands (run from repository root)

```bash
npm run test          # Run backend (Vitest) and frontend component (Vitest + RTL) suites
npm run test:api      # Run backend unit, integration, and PostgreSQL concurrency tests
npm run test:web      # Run frontend component and form tests
npm run test:e2e      # Run Playwright E2E journeys against live API, Web, and PostgreSQL
npm run lint          # Run ESLint across all TypeScript workspaces
npm run format:check  # Verify Prettier formatting
npm run build         # Compile backend TypeScript and build frontend Vite bundle
```

### Actual Observed Test Results

Executed against local PostgreSQL 16 (`localhost:5434` for API tests; `localhost:5433` for Playwright E2E) with zero skipped tests:

| Suite                        | Command                                                 | Files                                                                                                                                                     | Tests Passed       |
| ---------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **Backend (`apps/api`)**     | `npm run test:api`                                      | 8 files (`auth.register`, `auth.login`, `events.management`, `events.search`, `bookings.create`, `bookings.cancel`, `bookings.concurrency`, `validators`) | **49 / 49 passed** |
| **Frontend (`apps/web`)**    | `npm run test:web`                                      | 4 files (`AuthForms`, `EventDiscovery`, `BookingFlow`, `AdminUI`)                                                                                         | **8 / 8 passed**   |
| **End-to-End (Playwright)**  | `npm run test:e2e`                                      | 1 spec (`booking-journey.spec.ts`: user journey + admin journey)                                                                                          | **2 / 2 passed**   |
| **Production Builds & Lint** | `npm run build && npm run lint && npm run format:check` | Both workspaces                                                                                                                                           | **0 errors**       |

---

## Deployment Guide

1. **PostgreSQL (Managed)**: Provision PostgreSQL on Neon, Supabase, Render, or Railway. Set `DATABASE_URL` and run `npx prisma migrate deploy` inside `apps/api`.
2. **Backend (`apps/api` on Render / Railway)**:
   - Build command: `npm install && npm run db:generate && npm run build:api`
   - Start command: `npm run start -w apps/api`
   - Set `NODE_ENV=production`, strong `JWT_SECRET`, `DATABASE_URL`, and `CLIENT_URL` pointing to your deployed Vercel origin.
3. **Frontend (`apps/web` on Vercel)**:
   - Root directory: `apps/web` (or monorepo build `npm run build:web`)
   - Output directory: `dist`
   - Set `VITE_API_URL` to your deployed backend `/api` URL. Ensure HTTPS is enabled so `Secure` HTTP-only cookies work across origins (`SameSite=None; Secure` if frontend and API are on different top-level domains).

---

## Known Limitations

- **Cross-site cookie configuration**: The API currently issues `SameSite=Lax` cookies (`apps/api/src/utils/jwt.ts`), which is ideal when frontend and API share a site/proxy (as in local Vite proxy or same-domain reverse proxy). Deploying frontend and API on completely separate domains requires switching to `SameSite=None; Secure` or using the `Authorization: Bearer` header.
- **Event image hosting**: Events store an optional external `imageUrl` with category-specific fallback photography rather than hosting binary file uploads in object storage.
- **No payment gateway integration**: Ticket booking validates capacity and calculates exact `Decimal` totals, assuming immediate reservation without an external payment provider checkout step.

---

## My AI Usage

**Antigravity AI** was used as an engineering pair-programming assistant throughout this project, with every architectural choice, database constraint, test assertion, and UI implementation reviewed and verified against live PostgreSQL and browser execution.

- **Architecture & Database Design**: Antigravity helped structure the npm workspaces monorepo and translate business invariants into Prisma models plus custom PostgreSQL `CHECK` constraints and functional `LOWER(...)` unique indexes inside real migrations.
- **TDD Workflow & Test Authoring**: We followed strict **RED → GREEN → REFACTOR** cycles: writing failing integration and React Testing Library specs first, verifying expected failures, implementing the smallest clean solution, and adding PostgreSQL concurrency tests (5-seat contention and 12-user race for 3 seats) plus concurrent cancellation tests.
- **Implementation & Debugging**: Antigravity generated boilerplate routes, Zod schemas, and React pages, and helped diagnose real issues caught by testing, including an ESLint unused destructured field (`toSafeUser`), a `vite-env.d.ts` missing type reference, port `5173` conflict on the local machine (resolved cleanly by moving Stagecraft to `5174`), and a genuine React Query cache invalidation bug caught by Playwright E2E where cancelling a booking did not invalidate the `['event', id]` detail query.
- **Frontend Design**: Rather than accepting a generic dashboard look, I directed the visual system toward a warm editorial palette (`#FAF7F2` canvas, `Fraunces` serif headings, `Plus Jakarta Sans` UI copy, `JetBrains Mono` codes/prices) with restraint on gradients and zero synthetic metrics.
- **Documentation & Transparency**: Antigravity compiled the OpenAPI specification, Mermaid architecture/ER diagrams, and test reports directly from observed files and command outputs. All original conversation history is preserved verbatim in [`prompts/antigravity-session-transcript.jsonl`](prompts/antigravity-session-transcript.jsonl).

**Reflection on Advantages & Limitations**: AI pair-programming significantly accelerated boilerplate setup, schema translation, and comprehensive edge-case test generation. Its primary limitation is that generated frontend state wiring or environment assumptions (like React Query cache keys across route transitions, Windows Playwright binary policies, or port collisions) only become visible when tested end-to-end against real browsers and a live PostgreSQL instance, making strict TDD and Playwright E2E verification indispensable.

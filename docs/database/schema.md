# Database Schema & Constraints

Stagecraft persists all application state in PostgreSQL 16 via Prisma ORM with explicit database-level `CHECK` constraints and case-insensitive unique indexes.

## Entity Relationship Diagram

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
        string image_url "nullable"
        enum category "CONCERT | CONFERENCE | SPORTS | THEATRE | OTHER"
        timestamptz start_at
        timestamptz end_at "nullable"
        decimal ticket_price "DECIMAL(10,2) >= 0"
        int total_seats ">= 0"
        int available_seats "0 <= available <= total"
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at "soft delete"
    }

    BOOKINGS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        int tickets ">= 1"
        decimal unit_price_at_booking "DECIMAL(10,2) >= 0"
        decimal total_price "DECIMAL(12,2) >= 0"
        enum status "CONFIRMED | CANCELLED"
        timestamptz booked_at
        timestamptz cancelled_at "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
```

## Database Invariants (PostgreSQL Migration)

Applied in `apps/api/prisma/migrations/20261213020024_init/migration.sql`:

- **Case-insensitive uniqueness**:
  - `users_email_lower_key` on `LOWER("email")`
  - `events_event_code_lower_key` on `LOWER("event_code")`
- **Event `CHECK` constraints**:
  - `events_ticket_price_non_negative`: `ticket_price >= 0`
  - `events_total_seats_non_negative`: `total_seats >= 0`
  - `events_available_seats_non_negative`: `available_seats >= 0`
  - `events_available_lte_total`: `available_seats <= total_seats`
  - `events_end_after_start`: `end_at IS NULL OR end_at > start_at`
- **Booking `CHECK` constraints**:
  - `bookings_tickets_positive`: `tickets >= 1`
  - `bookings_unit_price_non_negative`: `unit_price_at_booking >= 0`
  - `bookings_total_price_non_negative`: `total_price >= 0`
- **Foreign key safety**:
  - `bookings.user_id -> users.id` (`ON DELETE RESTRICT`)
  - `bookings.event_id -> events.id` (`ON DELETE RESTRICT`)

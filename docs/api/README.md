# API Documentation

Interactive Swagger UI is served at **`GET /api/docs`** when the API server is running, and the OpenAPI 3.0.3 JSON specification is available at **`GET /api/docs.json`** (and exported to `docs/api/openapi.json`).

## Authentication Strategy

The API supports **HTTP-only `SameSite=Lax` cookies** (`token`) for browser sessions (protecting against XSS token exfiltration) as well as **`Authorization: Bearer <jwt>`** headers for programmatic/API clients.

## Endpoint Summary

| Method   | Path                        | Access        | Description                                           |
| -------- | --------------------------- | ------------- | ----------------------------------------------------- |
| `GET`    | `/api/health`               | Public        | Service health check                                  |
| `GET`    | `/api/docs`                 | Public        | Swagger UI interactive API explorer                   |
| `POST`   | `/api/auth/register`        | Public        | Register a new `USER` account                         |
| `POST`   | `/api/auth/login`           | Public        | Authenticate user and set auth cookie + JWT           |
| `POST`   | `/api/auth/logout`          | Public        | Clear authentication cookie                           |
| `GET`    | `/api/auth/me`              | Authenticated | Fetch current authenticated user profile              |
| `GET`    | `/api/events`               | Public        | List upcoming active events ordered by `startAt`      |
| `GET`    | `/api/events/search`        | Public        | Filter, search, sort, and paginate events             |
| `GET`    | `/api/events/:id`           | Public        | Fetch active event details by UUID                    |
| `POST`   | `/api/events`               | `ADMIN`       | Create a new event                                    |
| `PUT`    | `/api/events/:id`           | `ADMIN`       | Update event details without clobbering seats         |
| `DELETE` | `/api/events/:id`           | `ADMIN`       | Soft-delete event while preserving booking history    |
| `POST`   | `/api/events/:id/add-seats` | `ADMIN`       | Atomically increase `totalSeats` and `availableSeats` |
| `POST`   | `/api/events/:id/book`      | Authenticated | Transactionally book tickets (`1..availableSeats`)    |
| `GET`    | `/api/bookings/me`          | Authenticated | List authenticated user's booking history             |
| `POST`   | `/api/bookings/:id/cancel`  | Owner         | Transactionally cancel booking and restore seats      |

# Architecture

The design below follows the tutor workflow document. The current code provides a React/Express skeleton and a database health check through Prisma and Supabase PostgreSQL; Supabase authentication is implemented; business modules remain to be implemented. API details are in [api-contract.md](api-contract.md).

## Application structure

A React client communicates with one Express backend and a Supabase database. The diagram shows the intended request flow.

```mermaid
flowchart TD
    UI["React + Vite: tutor and student/parent interface"]
    API["API client: send requests and receive results"]
    R["Express routes: check access and validate input"]
    C["Controllers: handle requests and return responses"]
    S["Services: manage schedules, attendance and tuition"]
    D["Prisma: retrieve and save records"]
    DB[("Supabase PostgreSQL")]
    UI --> API
    API --> R
    R --> C
    C --> S
    S --> D
    D --> DB
```

| Layer | Responsibility |
| --- | --- |
| Frontend | Calendar, forms, lists, reports, API calls, and loading/error states |
| Routes and middleware | Route requests, validate input, authenticate users, and check permissions |
| Controllers | Translate validated requests and service results into HTTP responses |
| Services | Scheduling, attendance, tuition calculations, booking approval, and reporting |
| Database access | Prisma queries and atomic writes; no HTTP response handling |

The health check already uses routes, a controller, and a service. `backend/src/app.ts` registers middleware/routes, while `backend/src/server.ts` starts the server. Business modules will follow the same organization; Prisma is configured in `backend/src/config/prisma.ts`.

## Module boundaries

| Module | Records it manages | Used by |
| --- | --- | --- |
| Access | Login, token refresh/logout, invited registration, roles, and student access links | Every protected endpoint |
| Students | Student profile, parent contact, default rate, active status | Scheduling, tuition, portal |
| Scheduling | Individual sessions, available slots, booking requests, make-up links | Calendar, attendance |
| Attendance | Presence and per-session feedback | Tuition and progress reports |
| Finance | Manual payments and monthly fee breakdowns | Dashboard, fee reports, portal |
| Reporting | Read-only attendance, progress, and fee summaries | Dashboard, search, reports |

A session belongs directly to a student. Class grouping is an optional extension, not a prerequisite for scheduling or billing.

## Data flow and consistency

1. Scheduling creates a session and copies the student's current rate into its immutable `unitPrice`.
2. Attendance records whether the student attended and stores feedback for that session.
3. Finance calculates charges from attended sessions using their saved prices, then subtracts recorded payments.
4. Calendar, dashboard, reports, and the portal read the same session, attendance, and payment data.

Overlap checks and booking approval must run atomically with session creation. Attendance is unique per session. Archived students retain their history. Detailed write boundaries and migration requirements are listed in the API contract.

## Authentication and authorization

React sends credentials directly to Supabase Auth. The SDK manages persistence and token refresh. Express verifies access tokens and confirmed email status, bootstraps the existing `app_users` record idempotently, and uses its database role for authorization. Both Tutor and Student can register. See [Supabase setup](supabase-auth.md) for the implemented flow and deployment requirements.

## Runtime

- The backend verifies identity, role, and student ownership on each protected request. Hiding frontend controls does not enforce access.
- Database credentials stay on the server.
- Local frontend: `http://localhost:5173`; backend: `http://localhost:4000` by default. See [README.md](../README.md) for commands.
- The API client uses `VITE_SERVER_ORIGIN` for backend requests; CORS allows `CLIENT_ORIGIN`.
- `/health` runs a database query through Prisma. Database models and versioned migrations belong in `backend/prisma/`; the schema contains the reviewed application models.
- For the proposed cloud demo, host the frontend and backend separately with persistent database storage; configure allowed frontend origins and environment variables. Deployment configuration is not present yet.

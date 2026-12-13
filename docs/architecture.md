# Architecture

The design below follows the tutor workflow document. The current code provides a React/Express skeleton and a database health check through Prisma and Supabase PostgreSQL; business modules and authentication remain to be implemented. API details are in [api-contract.md](api-contract.md).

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

React submits login credentials to Express and receives an access/refresh token pair. Protected API calls send the access token as a Bearer token. Authentication middleware verifies the token; authorization then checks the server-managed role and linked student records before the controller runs.

Students/parents register through a tutor invitation; tutor accounts are provisioned separately. Refresh rotates the refresh token, and logout revokes the refresh session. Authentication provider integration and token/session storage are not implemented yet. Endpoint details are in [api-contract.md](api-contract.md#2-authentication-and-permissions).

## Runtime

- The backend verifies identity, role, and student ownership on each protected request. Hiding frontend controls does not enforce access.
- Database credentials stay on the server.
- Local frontend: `http://localhost:5173`; backend: `http://localhost:4000` by default. See [README.md](../README.md) for commands.
- Vite currently proxies only `/health`. Business APIs require a new `/api` proxy or an explicit backend URL.
- `/health` runs a database query through Prisma. Database models and versioned migrations belong in `backend/prisma/`; the schema currently has no application models.
- For the proposed cloud demo, host the frontend and backend separately with persistent database storage; configure allowed frontend origins and environment variables. Deployment configuration is not present yet.

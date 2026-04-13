# TaskFlow

A production-grade, full-stack task management platform built for the Zomato Greening India Tech engineering assignment. TaskFlow allows users to create projects and manage tasks via a clean, responsive Kanban-style interface.

## 1. Overview

TaskFlow serves as a robust REST API backend paired with a reactive Single Page Application (SPA). It provides secure user authentication, project workflows, statistical task aggregations, and an intuitive user interface.

### Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0 (Async), Alembic, Pydantic v2 |
| **Frontend** | React 18, TypeScript, Vite, React Router, TanStack Query, Zustand, Tailwind CSS |
| **Database** | PostgreSQL 16 (via `asyncpg`) |
| **Infrastructure** | Docker, Docker Compose, Nginx (Reverse Proxy) |

## 2. Architecture Decisions

Building a reliable system within a 72-hour window requires deliberate trade-offs. Here is the rationale behind the primary technical decisions:

- **FastAPI over Go:** While Go is the highly recommended language for Zomato's backend systems due to performance, Python with FastAPI was chosen to maximize implementation speed, ensure robust error handling patterns, and allow deep focus strictly on business logic within the tight assignment timeframe (as permitted by the instructions regarding language choice).
- **SQLAlchemy Async vs. Raw Queries:** Using a robust ORM provides crucial type safety and native migration generation (Alembic). Async SQLAlchemy 2.0 combines the performance of asynchronous I/O with absolute protection against SQL injection and dramatically simpler relational data mapping.
- **TanStack Query on the Frontend:** Selected over Redux/Zustand for server data, as it inherently handles caching, background fetching, deduplication, and declarative pessimistic/optimistic UI updates out of the box.
- **What was intentionally left out:**
  - *WebSocket Real-Time Updates:* Dropped to manage scope; currently relies on REST and cache invalidations on mutation.
  - *Rate Limiting & Email Verification:* Deferred, focusing strictly on fulfilling the core task workflows and authorization assertions perfectly first.

## 3. Running Locally

The entire stack is containerized. To spin up the complete application (Frontend, Backend API, and Database) locally, follow these steps:

```bash
# Clone the repository
git clone https://github.com/jaichanaditya03/taskflow-jaichan.git

# Set up environment variables
cp .env.example .env

# Build and start the infrastructure
docker compose up -d --build
```

- **Frontend App:** [http://localhost:3000](http://localhost:3000)
- **Backend API Docs (Swagger):** [http://localhost:8080/docs](http://localhost:8080/docs)

# If you want to stop the application
```bash
docker compose down -v
```

## 4. Running Migrations

Database schema migrations are handled cleanly. 
By default, **migrations execute automatically** when starting the environment. The `entrypoint.sh` script waits for PostgreSQL to become healthy, runs `alembic upgrade head`, and seamlessly inserts initial seed data (completely idempotently).

If you need to run them manually inside the running backend container, execute:
```bash
docker compose exec backend alembic upgrade head
```

## 5. Test Credentials

The database seeds automatically with a demo user account and pre-populated project tasks.

- **Email:** `test@example.com`
- **Password:** `password123`

## 6. Screenshots

*(Add your screenshots to a `docs/` or `assets/` folder in the repository and link them below!)*

<details>
<summary>Click to view screenshots</summary>

### Login View
![Login](./assets/login.png)

### Projects page
![Projects page](./assets/project.png)

### Kanban page
![Kanban page](./assets/kanban.png)

</details>

## 7. API Reference

All requests aside from authentication require a JWT payload via the `Authorization: Bearer <token>` header.

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | No | Creates a new user account |
| `POST` | `/auth/login` | No | Authenticates user and issues JWT |
| `GET` | `/projects/` | Yes | Retrieves list of associated projects |
| `POST` | `/projects/` | Yes | Creates a new user project |
| `GET` | `/projects/{id}` | Yes | Retrieves project specifics including nested tasks |
| `PATCH` | `/projects/{id}` | Yes | Updates project attributes (Requires Ownership) |
| `DELETE` | `/projects/{id}` | Yes | Deletes project and cascades tasks (Requires Ownership) |
| `GET` | `/projects/{id}/stats` | Yes | Aggregates tasks counts by status & assignee |
| `GET` | `/projects/{id}/tasks` | Yes | Lists tasks for a project with optional filters (`status`, `assignee`) |
| `POST` | `/projects/{id}/tasks` | Yes | Creates a new task in the specified project |
| `PATCH` | `/tasks/{id}` | Yes | Modifies a task (attributes, status, assignment) |
| `DELETE` | `/tasks/{id}` | Yes | Removes a task from a project |

## 8. What You'd Do With More Time

Given extended runway, the following features and adjustments would immediately hit the roadmap:
- **WebSocket functionality:** For real-time updates pushed to clients seamlessly when task states shift.
- **Pagination:** Essential implementation on list endpoints (like `/projects/` and `/tasks/`) to guarantee performance at scale.
- **Improved Security UX:** Email verifications on signup with a robust Mail delivery queue.
- **API Defense mechanisms:** Explicit rate limiting (e.g., via Redis) on the authentication endpoints to prevent brute-forcing.
- **RBAC:** Implementation of proper Role-Based Access Controls handling Admin, Member, and read-only Viewer access levels per project.
- **E2E Testing:** Playwright suites covering all core visual regression and application UI lifecycle flows.
- **Token rotations:** Exchanging the single long-lived access token mechanism for short-lived access coupled with secure, HttpOnly, rotating refresh token workflows.

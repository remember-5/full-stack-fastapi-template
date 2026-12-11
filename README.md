# FastAPI Full-Stack Project

**English** | [简体中文](./README.zh-CN.md)

This is a FastAPI + React full-stack application based on the Full Stack FastAPI Template. The root README is a project overview and quick entry point. For day-to-day implementation details, use the backend and frontend README.

## Stack

Backend:

- FastAPI
- PostgreSQL
- Pydantic v2
- Alembic
- PyJWT
- SQLAlchemy
- pytest
- uv for Python dependency management

Frontend:

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui and Radix UI
- TanStack Router and TanStack Query
- Playwright
- Bun for frontend scripts

Infrastructure:

- Docker Compose for local development and deployment
- Traefik reverse proxy configuration
- Mailpit for local email testing
- Sentry support when configured

## Project Layout

```text
.
├── backend/              # FastAPI application, migrations, backend tests
├── frontend/             # React application, generated API client, E2E tests
├── compose.yml           # Main Docker Compose stack
├── compose.override.yml  # Local development Compose overrides
├── Makefile              # Common development commands from the repository root
├── package.json          # Root Bun workspace scripts for frontend commands
├── README.md             # English documentation
└── README.zh-CN.md       # Simplified Chinese documentation
```

## Quick Start With Docker

Copy the example environment file and update local values before running the stack:

```bash
cp .env.example .env
```

At minimum, change secrets before deployment:

- `SECRET_KEY`
- `FIRST_SUPERUSER_PASSWORD`
- `POSTGRES_PASSWORD`

Generate a secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Install dependencies and generate the API client before starting the local Docker Compose stack:

```bash
make install
make client
docker compose watch
```

The Docker stack exposes:

- API: `http://localhost:8000`
- API docs: `http://localhost:8000/docs`
- Frontend container: `http://localhost:5173`
- Adminer: `http://localhost:8080`
- Mailpit: `http://localhost:8025`

For frontend work, the host Vite server is usually faster than rebuilding the
frontend Docker image. In another terminal, stop the frontend container to free
port 5173, then start Vite from the repository root:

```bash
docker compose stop frontend
make dev-frontend
```

The frontend development server runs at `http://localhost:5173/`.

## Local Development Without Backend Docker

You can run the backend and frontend directly on the host. You still need a
PostgreSQL database that matches `.env`; the default `.env.example` values use:

- `POSTGRES_SERVER=localhost`
- `POSTGRES_PORT=5432`
- `POSTGRES_DB=app`
- `POSTGRES_USER=postgres`
- `POSTGRES_PASSWORD=changethis`

With `.env` configured, run these commands from the repository root. Stop any
Docker backend or frontend containers first so ports 8000 and 5173 are available:

```bash
make install
make client
make infra
make init-db
make dev-backend
```

`make infra` starts only PostgreSQL. For host development without email, set
`SMTP_HOST=` in `.env`. See [Local Email with Mailpit](#local-email-with-mailpit)
when working on email flows.

In a second terminal, run the frontend from the repository root:

```bash
make dev-frontend
```

The local frontend talks to the API at `http://localhost:8000` by default. To point it elsewhere, set `VITE_API_URL` in `frontend/.env`.

## Generated Frontend API Client

Git ignores `frontend/openapi.json` and `frontend/src/client/`. Keep both as local
build artifacts so each branch regenerates them from its backend API contract.
After installing dependencies in a fresh checkout, or after a pull, branch switch,
or edit that affects the API contract, run the generator from the repository root:

```bash
make client
```

That target:

- uses backend Settings to load `.env`, falling back to `.env.example` only when
  `.env` is absent; exported environment variables take precedence;
- exports the current backend OpenAPI schema into `frontend/openapi.json`;
- runs the frontend `generate-client` script.

If you only want to verify that `frontend/openapi.json` is in sync with the backend schema:

```bash
make check-openapi
```

The check compares JSON content, ignoring whitespace and object key order, and
never rewrites the snapshot. Both commands share
`backend/app/commands/export_openapi.py`; writing uses an atomic replacement.
Neither command needs a running API server or database. Set `APP_ENV_FILE` to an
absolute dotenv path to explicitly select configuration for the command.

Run `make client` before starting the frontend, building it, or running focused
frontend checks that consume the SDK. `make check` regenerates both artifacts
before running lint, frontend type checks, and backend tests.

## Local Automated Tests

With dependencies installed, run these commands from the repository root:

```bash
make infra
make test-backend
```

Unit tests run without PostgreSQL. Integration and migration tests use fresh
`app_test_<UUID>` databases on the configured PostgreSQL instance and remove
them when the run ends. Pass pytest options through `ARGS`, for example
`make test-backend ARGS="-x -k login"`.

Initialize the development database if needed, then start the development
backend for browser tests. Start Mailpit for the password recovery test and
check the [local email settings](#local-email-with-mailpit). Install Chromium
once and after each Playwright upgrade.

```bash
make client
make init-db
docker compose up -d --wait mailpit
(cd frontend && bunx playwright install chromium)
make dev-backend
```

Run Playwright from a second terminal.

```bash
make test-frontend
make test-frontend ARGS="reset-password.spec.ts"
make test-ui
```

Playwright starts or reuses Vite and uses the configured development backend.
Browser tests create and modify data in the development database. Browser
reports are saved to `frontend/playwright-report/` and
`frontend/test-results/`. Backend coverage is saved to `backend/htmlcov/`.

### Playwright in Docker

Run browser tests in the Playwright **1.62.1** image with the development
Compose services from the repository root.

```bash
make client
docker compose up -d --build --wait backend mailpit
docker compose run --rm --build playwright
docker compose run --rm playwright bunx playwright test reset-password.spec.ts
```

The `test` profile keeps Playwright out of ordinary `docker compose up` runs.
Playwright starts Vite in the test container and uses the Compose backend at
`http://backend:8000` and Mailpit at `http://mailpit:8025`. Docker browser tests
use the configured development database. Reports are written to
`frontend/playwright-report/` and `frontend/test-results/`.

### Local Email with Mailpit

Run `docker compose up -d --wait mailpit` from the repository root to start
Mailpit. Open `http://localhost:8025` to inspect captured emails. For a backend
running on the host, configure `.env` with
`SMTP_HOST=localhost`, `SMTP_PORT=1025`, `SMTP_TLS=False`, `SMTP_SSL=False`, and
`MAILPIT_HOST=http://localhost:8025` for browser tests. Existing `.env` files are
not automatically updated. The Docker backend uses `SMTP_HOST=mailpit`.
Password recovery tests search Mailpit by the test user's unique recipient address.
Mailpit is for local development and tests; deployments should use their SMTP provider.

## Common Commands

Run `make` or `make help` from the repository root to list all shortcuts. The
Makefile uses the existing scripts and requires Make, Bash, uv, Bun, and Docker
Compose for their respective commands.

For local development, first copy `.env.example` to `.env` and configure it as
described above, then run:

```bash
make install
make client
make infra
make init-db
make dev-backend
```

In a second terminal, run `make dev-frontend`. The local development servers run
in the foreground. Use either the local servers or the full Docker stack to
avoid binding the same ports twice.

| Command | Purpose |
|---|---|
| `make up` / `make down` | Start or remove the Docker stack; `down` retains data volumes. |
| `make watch` | Start Docker Compose watch mode. |
| `make ps` / `make logs` | Inspect service status or follow logs. |
| `make build` / `make restart` | Build Docker images or restart services. |
| `make shell` | Open Bash in the running backend container. |
| `make lint` / `make format` | Check code or apply formatting and automatic fixes. |
| `make check` | Generate the API client, then run lint, frontend type checks, and backend tests. |
| `make typecheck` | Check frontend TypeScript without building. |
| `make test-backend` | Run backend tests with terminal and HTML coverage reports. |
| `make test-frontend` / `make test-ui` | Run Playwright tests or open their UI. |
| `make build-frontend` | Type-check and build the frontend. |
| `make client` / `make check-openapi` | Regenerate the API client or verify schema consistency. |
| `make migrate` / `make migrate-docker` | Apply migrations locally or in the running backend container. |
| `make migration MSG="describe change"` | Generate a migration locally; review and commit the resulting file. |
| `make migration-history` | Show local Alembic migration history. |

Use `SERVICE` to select a service for `up`, `logs`, `build`, or `restart`. Use
`ARGS` to pass extra test arguments, quoting multi-word argument values inside
the outer quotes:

```bash
make logs SERVICE=backend
make restart SERVICE=backend
make test-backend ARGS="-x -k 'login or signup'"
make test-frontend ARGS="--project=chromium"
make migration MSG="add users index"
```

Integration and migration tests require PostgreSQL. Host Playwright requires
the development backend and Mailpit, and starts or reuses Vite.
`make check` does not run Playwright tests or the frontend build.
Its steps run sequentially through the individual Make targets and stop on failure.
Frontend type checks use the same configuration as the production build;
Playwright test files are excluded.
`make format` includes the existing frontend script's unsafe automatic fixes;
review its changes before committing.

`make test-backend` runs `backend/scripts/test.sh` against the configured
PostgreSQL instance using disposable test databases.

The underlying commands remain available:

Install backend dependencies from the host:

```bash
(cd backend && uv sync)
```

Enter the backend container:

```bash
docker compose exec backend bash
```

Run backend tests:

```bash
(cd backend && bash ./scripts/test.sh)
```

Run backend tests on the host, including when PostgreSQL runs in Docker. The
backend image contains application code but does not include the test suite or
all root configuration files needed by the tests.

Run frontend checks from the repository root:

```bash
bun run lint
bun run test
```

Run database migrations inside the backend container:

```bash
docker compose exec backend alembic upgrade head
```

Create a migration on the host after backend model changes, from the repository
root with the database configured in `.env` running:

```bash
make migration MSG="describe change"
```

Review and commit the generated files under `backend/app/alembic/versions/`.
Compose Watch synchronizes host changes into the container; files generated
inside the container are not copied back. Before applying a new migration in
Docker, let Watch synchronize it or rebuild and recreate the backend container.

## Documentation

- Backend development: [backend/README.md](./backend/README.md)
- Backend architecture and AI-agent rules: [backend/AGENTS.md](./backend/AGENTS.md)
- Frontend development: [frontend/README.md](./frontend/README.md)
- License and original copyright notice: [LICENSE](./LICENSE)

Use [backend/AGENTS.md](./backend/AGENTS.md) as the source of truth for backend architecture rules when making backend changes.

## Attribution

This project is based on the [Full Stack FastAPI Template](https://github.com/fastapi/full-stack-fastapi-template),
licensed under the MIT license. The original copyright notice is retained in [LICENSE](./LICENSE).

Backend architecture rules are inspired by [FastAPI Best Practices](https://github.com/zhanymkanov/fastapi-best-practices)
and are adapted for this repository in [backend/AGENTS.md](./backend/AGENTS.md).

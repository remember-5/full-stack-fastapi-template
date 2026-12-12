# Backend Guidelines

Keep the Python package named `app`. Use strict typing and consult the
dependency manifest for supported versions. [pyproject.toml](pyproject.toml)

## Domains and API Contracts

- Put domain routers, services, and dependencies in `app/modules/<domain>`.
  Keep shared infrastructure in `app/core` and register routers in the API
  aggregator. Keep global settings in the shared Pydantic settings module.
  [Router aggregation](app/api/main.py) · [Settings](app/core/config.py)
- Keep SQLAlchemy ORM models in domain `models.py` and Pydantic API schemas
  in `schemas.py`. Use `app/core/models.py` for shared ORM mixins and helpers.
  Put business validation that needs external state in services or dependencies.
  Use `snake_case` for modules and functions and `PascalCase` for classes.
- Keep authentication, tokens, login, and password reset in `auth`. Keep user
  data, persistence, and administration in `users`. Use PyJWT for tokens and
  reuse the existing services and dependencies across the two modules.
  [Auth service](app/modules/auth/service.py) ·
  [Auth dependencies](app/modules/auth/dependencies.py) ·
  [Users dependencies](app/modules/users/dependencies.py)
- Use `OAuth2PasswordBearer` for missing credentials (401 with
  `WWW-Authenticate: Bearer`). Raise `InvalidToken` for expired or invalid
  access tokens, including deleted or disabled accounts (401 with
  `WWW-Authenticate: Bearer error="invalid_token"`). Use 403 for permission
  checks on authenticated users. Invalid login credentials and invalid
  password reset tokens return 400. [Auth errors](app/modules/auth/exceptions.py)
- Use small `Annotated` dependencies for reusable existence, ownership,
  and permission checks. Declare API response models and success status codes
  explicitly where applicable.
- Define business exceptions in the domain's `exceptions.py` and their
  codes in `constants.py`. The global handler returns `detail` and `code`
  for business errors. Preserve FastAPI's default 422 validation response.
  [Exception handler](app/core/exceptions.py)
- When the API contract changes, follow the root `make client` workflow.
  [Generated API client](../AGENTS.md#generated-api-client)

## Async I/O and Persistence

- Use `async def` and await nonblocking I/O. Use a sync route for wholly
  blocking I/O or offload blocking calls from async routes to a threadpool.
  Run CPU-heavy work in a worker process.
- Use the shared SQLAlchemy `AsyncSession` for request work. `SessionDep`
  uses `Depends(get_session, scope="function")`, so `get_session` finishes
  before the response is sent. It commits on success and rolls back and
  re-raises on exceptions. Services use `flush()` and `refresh()` as needed.
  Leave commit and rollback to the session dependency or to the command or
  test fixture that owns the session. [SessionDep and get_session](app/core/database.py)
- Pass `actor_id` to services writing user-audited records. Use the shared
  audit fields and let SQLAlchemy's `onupdate` maintain `updated_at`.
  [ORM mixins](app/core/models.py) · [Users service](app/modules/users/service.py)
- Use plural `snake_case` table names and `snake_case` columns. Use `_at` for
  timestamps, `_date` for dates, and consistent names for foreign keys that
  represent the same relationship. Use SQL for filtering, sorting, and aggregation.
- Use incremental, static Alembic revisions and shared `Base.metadata`.
  Provide a downgrade or document why the revision is irreversible. Follow
  the root workflow to generate, review, and apply migrations.
  [Alembic environment](app/alembic/env.py) ·
  [Migration workflow](../AGENTS.md#database-migrations)

## Verification

- Run `bash scripts/lint.sh` from `backend/` for mypy, ty, and Ruff checks.
- Run `make test-backend` on the host with PostgreSQL available. Use the `db`
  fixture to opt into a migrated temporary database. Reuse the session override
  for API tests with `httpx.AsyncClient` and `ASGITransport`. The suite includes
  the Alembic check.
  [Test database](tests/utils/database.py) · [Test fixtures](tests/conftest.py)
- Add focused `test_*.py` cases for changed services, dependencies, and API
  contracts. Cover migration changes in [tests/scripts](tests/scripts).

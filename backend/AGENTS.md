# Backend Guidelines

Keep the package named `app`. Use strict typing in application code and tests.
See [pyproject.toml](pyproject.toml) for versions and tooling.

## Domain Responsibilities

- Add files under `app/modules/<domain>` only as needed. Register routers in
  [app/api/main.py](app/api/main.py). Within `app`, `app/core` may import only
  other core code. Keep global settings in [core/config.py](app/core/config.py).
- Use `router.py` for HTTP, `dependencies.py` for small `Annotated` dependencies,
  `service.py` for workflows and business rules, and `repository.py` for SQL.
  Keep SQLAlchemy `models.py` separate from Pydantic `schemas.py`. Validate
  external state in services or dependencies, not schema validators.
- Call other domains through services, never their routers or repositories.
  Keep service imports acyclic. HTTP dependencies may reuse authentication
  dependencies from another domain.
- [Auth](app/modules/auth/service.py) checks credentials and handles recovery.
  Issue and validate JWTs with PyJWT in [tokens.py](app/modules/auth/tokens.py).
  [Users](app/modules/users/service.py) owns accounts and all password writes.
  Login verifies credentials without modifying the user record.

## API Contracts

- Authenticate and check caller/path permissions before loading the target.
  Test both existing and missing targets: a 404 must not mask a 401 or 403.
- Use `OAuth2PasswordBearer` for missing credentials (401, `WWW-Authenticate:
  Bearer`). Raise `InvalidToken` for expired or invalid access tokens and deleted
  or disabled accounts (401, `WWW-Authenticate: Bearer error="invalid_token"`).
  Return 403 for insufficient permissions and 400 for invalid login credentials
  or reset tokens. Keep recovery responses independent of account existence.
- Declare response models and non-default success codes explicitly. Define
  domain errors in `exceptions.py` and stable codes in `constants.py`. Preserve
  the [business error](app/core/exceptions.py) fields `detail` and `code` and
  FastAPI's default 422 response. Follow the [client workflow](../AGENTS.md#generated-api-client)
  for contract changes.

## Async I/O and Persistence

- Await async I/O. Offload blocking calls to threads and CPU-bound Python work
  to processes. Use the [async password helpers](app/core/security.py) to run
  Argon2 in its dedicated, concurrency-limited thread pool.
- Use [SessionDep](app/core/database.py) for request work. Keep `scope="function"`
  so `get_session` commits before sending the response or rolls back and re-raises
  on failure. Repositories may flush and refresh. Only the owning dependency,
  command or test fixture commits or rolls back. Never share an `AsyncSession`
  across concurrent tasks.
- Send write notifications only after commit. Pass plain values, never sessions
  or ORM objects, to background tasks. Never email or log plaintext passwords.
- Pass `actor_id` for audited writes when known. Use [shared mixins](app/core/models.py)
  and let SQLAlchemy's `onupdate` maintain `updated_at`.
- Use plural `snake_case` tables, `snake_case` columns, `_at` for timestamps,
  `_date` for dates and consistent foreign key names. Filter, sort and aggregate
  in SQL. Uniqueness prechecks can race: at flush, map only known PostgreSQL
  unique violations by constraint name to 409. Re-raise other database errors.
- [Alembic](app/alembic/env.py) discovers `app/modules/<domain>/models.py`
  through shared `Base.metadata` without router registration. Use incremental,
  static [migrations](../AGENTS.md#database-migrations) with a downgrade or
  document why the change is irreversible.

## Verification

- From `backend/`, run `bash scripts/lint.sh` for mypy, ty and Ruff on `app` and `tests`.
- Add focused tests for changed services, permissions and API contracts. Reuse
  the [db and client fixtures](tests/conftest.py) for rollback and session overrides.
  Run `make test-backend` from the repository root on the host with PostgreSQL for the full suite,
  including [migration checks](tests/scripts/test_migrations.py).

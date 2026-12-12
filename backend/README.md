# FastAPI Project - Backend

**English** | [简体中文](./README.zh-CN.md)

This directory contains the FastAPI backend application, Alembic migrations, backend tests, and backend-specific helper scripts.

For strict backend architecture rules, read [AGENTS.md](./AGENTS.md). This README is the developer-facing workflow and convention guide.

## Requirements

- Python 3.14+; `.python-version` pins local development to 3.14.7, matching the Docker image.
- [Docker](https://www.docker.com/)
- [uv](https://docs.astral.sh/uv/) for Python package and environment management

## Docker Compose

Start the local development environment from the repository root:

```console
$ docker compose watch
```

Enter the running backend container:

```console
$ docker compose exec backend bash
```

Inside the container, the working directory is `/app/backend` and application
code is under `/app/backend/app`. The image copies this code during the build;
Compose Watch synchronizes subsequent host changes into `/app/backend`.

## General Workflow

From `./backend/`, install dependencies with:

```console
$ uv sync
```

Activate the virtual environment with:

```console
$ source ../.venv/bin/activate
```

Make sure your editor is using the Python interpreter at
`.venv/bin/python` from the repository root.

## Architecture

[app/api/main.py](app/api/main.py) connects the domain routers to FastAPI.
Shared infrastructure lives in `app/core`, standalone commands in `app/commands`.

Add only the files a domain needs. [System](app/modules/system) serves health
and ping requests with a router and schemas. [Users](app/modules/users) also
needs permissions, business rules and persistence. For example, consider
`PATCH /api/v1/users/{user_id}`:

1. FastAPI validates the request against a Pydantic schema. Dependencies check
   the caller's identity and administrator role before loading the target.
2. The router passes the update and actor ID to the users service. The service
   checks business rules and asks the repository to flush changes through the
   SQLAlchemy async ORM.
3. [SessionDep](app/core/database.py) commits before sending the response or
   rolls back on failure. Commands and test fixtures manage their own transactions.

`auth.service` reads accounts through `users.service` during login without
modifying them. Password resets use `users.service` to store the new hash.
The users service never calls the auth service. At the
HTTP layer, users endpoints reuse the [current user dependency](app/modules/auth/dependencies.py).

## API Conventions

The default API prefix is `/api/v1`. Branch on the stable `code` in business
errors, not the Chinese `detail` text. Request validation errors keep FastAPI's
default 422 response.

Example business error shape:

```json
{
  "detail": "用户不存在",
  "code": "USER_NOT_FOUND"
}
```

## Migrations

Alembic loads each `app/modules/<domain>/models.py` before comparing the shared
`Base.metadata` in `app/core/database.py` with the database. New domains do not
need a router or a manual import in `app/alembic/env.py`.

After changing a model, generate a revision on the host from the repository
root, with the PostgreSQL instance configured in `.env` running:

```bash
make migration MSG="Add column last_name to User model"
```

Review the generated file under `backend/app/alembic/versions/`, then apply it
using the local backend environment:

```bash
make migrate
```

Alternatively, use `make migrate-docker` to apply migrations in the running
backend container. First let Compose Watch synchronize the revision, or rebuild
and recreate the container so it contains the new file. Watch copies changes
from the host into the container only; revisions generated inside the container
do not automatically appear in your working tree.

Do not use `metadata.create_all()` as the application migration strategy. Use
Alembic for schema changes and commit generated revision files.

## Backend Tests

Run tests on the host from the repository root after installing dependencies.

```bash
# Full suite with PostgreSQL (add ARGS="-x" to stop on the first failure):
make test-backend
```

Tests using the `db` fixture share a migrated `app_test_<UUID>` database per
pytest session. The fixture rolls back each test's writes. Concurrent signup
tests use separate databases so independent transactions can commit. Migration
tests start from an empty database and run `alembic upgrade head` and `alembic check`.

The fixtures verify the database name on the connections used to seed data and
run each test. Before running migrations, the test helper checks the temporary
database name on a separate connection and passes the same URL to Alembic.
Each concurrent run gets its own database. At teardown, the helper opens a fresh
maintenance connection to remove the database it created. If a run is forcibly
killed, verify that its temporary database is abandoned before removing it
manually.

The backend image does not include `backend/tests` or all root configuration
files required by the test suite. Use the host test command even when PostgreSQL
runs in Docker. Extra arguments passed through `ARGS` are forwarded to pytest.

Coverage is saved to `backend/htmlcov/index.html`. Open it in your browser to
inspect coverage.

## Docker Compose Override

During development, you can change Docker Compose settings that affect only the
local development environment in `compose.override.yml`.

While `docker compose watch` is running, host backend code changes are
synchronized into `/app/backend` in the container. A plain `docker compose up`
does not enable this synchronization. Changes to `backend/pyproject.toml`
trigger an image rebuild.

The local override runs `fastapi run --reload` instead of the production command.
It starts a single server process and reloads whenever code changes. If a syntax
error stops the process, fix the error and restart the stack:

```console
$ docker compose watch
```

There is also a commented-out `command` override that keeps the backend container
alive without starting the app. You can use it to enter the container and start a
live reload server manually:

```console
$ fastapi run --reload app/main.py
```

## VS Code

The repository includes a VS Code launch configuration for backend debugging.
Select the repository root `.venv/bin/python` interpreter. To use test discovery,
configure pytest for the `backend/tests` directory through VS Code's Python
testing setup.

## Email Templates

The email templates are in `./backend/app/email-templates/`.

- `src` contains MJML source files.
- `build` contains the final HTML templates used by the application.

Install the [MJML extension](https://github.com/mjmlio/vscode-mjml) in VS Code.
After creating or editing a `.mjml` file in `src`, run `MJML: Export to HTML`
from the command palette and save the generated `.html` file in `build`.

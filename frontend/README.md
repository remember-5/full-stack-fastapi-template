# Frontend development

**English** | [简体中文](README.zh-CN.md)

## Local development

Use Bun for workspace scripts and Node.js 22.18+ for the OpenAPI generator.
Run commands from the **repository root** unless noted. Configure the root
`.env` from `.env.example` and follow the [host setup](../README.md#local-development-without-backend-docker)
to start the API and PostgreSQL. With an existing development API, run:

```bash
make install
make client
make dev-frontend
```

Open `http://localhost:5173/`. Stop the Compose frontend first if it owns
that port. The default API is `http://localhost:8000`. To change it for one
run, use `VITE_API_URL=https://api.example.com make dev-frontend`.
Never put secrets in `VITE_*` variables.

## Where to make changes

| Task | Starting point |
| --- | --- |
| Add a page | [File routes](src/routes) handle access and URL state. Build the screen under [features](src/features). |
| Change sign-in or logout | [Session controller](src/features/auth/auth-controller.ts), [current user](src/features/auth/current-user.ts), [return paths](src/features/auth/login-redirect.ts) |
| Change account settings | [Settings dialog](src/features/settings/account-settings-dialog.tsx) and [user validation](src/features/users/user-form-schema.ts) |
| Add a table filter | [URL and API parameters](src/features/users/user-table-state.ts), [filters](src/features/users/user-table-filters.tsx), [queries](src/features/users/user-queries.ts) |
| Change shared UI | [App shell](src/components/app-shell), [controls](src/components/controls), [theme](src/index.css) |

In the [users page](src/features/users/users-page.tsx), search updates the URL
immediately but waits 300 ms before fetching. Filters, sorting and pagination
survive refresh and history navigation. Column visibility stays local. Date
filters use local calendar days with an inclusive start and exclusive end.
The server filters and sorts before pagination and returns the filtered count.

See [frontend guidelines](AGENTS.md) for cache, form and accessibility rules.

## Generated files and checks

- Run `make client` after installation, pulls, branch changes or API changes.
  It regenerates `frontend/openapi.json` and `frontend/src/client/` without a
  running server. `make check-openapi` compares the snapshot without writing it.
- Edit `src/routes/`, not `src/routeTree.gen.ts`. Vite, type checks and builds
  regenerate the route tree. Keep all three generated artifacts out of Git.

| Command | Scope |
| --- | --- |
| `bun run lint` | Check frontend files with Biome. Warnings fail the check. |
| `(cd frontend && bun run format)` | Apply formatting and safe Biome fixes. |
| `make typecheck` | Check the app, tests, scripts and tool configuration without bundling. |
| `make build-frontend` | Run the same type check, then build `frontend/dist/` with Vite. |

## Browser tests

**Use a development database.** Playwright signs in with `FIRST_SUPERUSER`
and `FIRST_SUPERUSER_PASSWORD` and writes data through the configured API.
The password recovery test also needs [Mailpit](../README.md#local-email-with-mailpit).

### Host

After `make install` and `make client`, start the services below if not already
running. Install Chromium once and after upgrading Playwright.

```bash
make infra
make init-db
docker compose up -d --wait mailpit
(cd frontend && bunx playwright install chromium)
make dev-backend
```

In another terminal, choose a command:

```bash
make test-frontend
make test-frontend ARGS="admin.spec.ts user-table.spec.ts"
make test-ui
```

Playwright starts or reuses Vite locally. To use an existing frontend, set
`PLAYWRIGHT_BASE_URL` and set `VITE_API_URL` to the same API that frontend uses.
See [test configuration](tests/config.ts) and [Playwright settings](playwright.config.ts).

### Docker

Use the development Compose services instead of the host backend. Generate the
SDK on the host before building the test image. The `test` profile keeps
Playwright out of ordinary `docker compose up` runs.

```bash
make client
docker compose up -d --build --wait backend mailpit
docker compose run --rm --build playwright
```

The test container runs Vite and uses `http://backend:8000` and
`http://mailpit:8025`. To run a subset with the built image, use
`docker compose run --rm playwright bun run test reset-password.spec.ts`.

Both workflows default to `frontend/playwright-report/` for HTML and
`frontend/test-results/` for JUnit XML, failure screenshots and traces.
Run `(cd frontend && bunx playwright show-report)` to view the report.

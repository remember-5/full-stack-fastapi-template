# FastAPI Project - Frontend

**English** | [简体中文](./README.zh-CN.md)

The frontend is built with Vite, React, TypeScript, TanStack Router, TanStack Query, Tailwind CSS, shadcn/ui, Radix UI, and Playwright.

## Requirements

- [Bun](https://bun.sh/) recommended
- [Node.js](https://nodejs.org/) 22.18+ for tools executed with Node, including
  the OpenAPI client generator; repository scripts use Bun.

## Quick Start

Run these commands from the repository root.

```bash
make install
make client
make dev-frontend
```

Then open your browser at `http://localhost:5173/`.

The live server is not running inside Docker. It is the recommended local
development workflow because it supports fast reloads without rebuilding the
frontend Docker image.

## Root Workspace Commands

The repository root forwards development, lint, and browser test commands to
the `frontend` workspace.

```bash
bun run dev
bun run lint
bun run test
bun run test:ui
```

Equivalent frontend-local commands are available in `frontend/package.json`,
including:

```bash
bun run build
bun run typecheck
bun run preview
bun run generate-client
```

## Frontend Stack

- React and TypeScript for UI code.
- Vite for development and production builds.
- Tailwind CSS for styling.
- shadcn/ui and Radix UI for component primitives.
- TanStack Router for file-based routing.
- TanStack Query for server state and API requests.
- Playwright for end-to-end tests.
- Biome for frontend linting and formatting.
- `@hey-api/openapi-ts` for generated API client code.

## Code Structure

- `frontend/src` - main frontend code.
- `frontend/public` - static assets.
- `frontend/src/client` - generated OpenAPI client.
- `frontend/src/components` - reusable UI components.
- `frontend/src/hooks` - custom hooks.
- `frontend/src/routes` - route modules and pages.
- `frontend/tests` - Playwright end-to-end tests.

## Data Tables

Reusable table controls live in `src/components/controls/data-table/`. `DataTable`
accepts a TanStack Table instance; compose its toolbar with `DataTableToolbar`,
`DataTableSearch`, and `DataTableViewOptions`. Keep business columns, filters, API
calls, and URL state in the feature. The user administration page in
`src/features/users/` is the reference implementation.

The user table supports username/email search, role/status/creation-date filters,
single-column sorting, pagination (10/20/50/100 rows), and column visibility.
Use a column header menu to sort or hide it, and **显示列** to show it again or
restore all default columns. Row actions always remain available. Visibility is
local to the mounted page and resets when the page is reopened.

Search, filters, sorting, and pagination are validated URL parameters, so refresh
and browser history restore them. Typing replaces the current history entry and
API requests are debounced by 300 ms; other table actions add history entries.
Changing a filter, sort, or page size returns to page one. Deleting the last row
on a page moves to the last remaining page.

The users API filters and sorts **before** pagination and returns the filtered
count. Username/email matching is case-insensitive literal substring matching.
Sorting defaults to newest creation time first, uses the user ID as a stable
tiebreaker, and places null names last. Date presets cover local calendar days
(today, or today plus the preceding 6/29 days); the client sends timezone-aware
boundaries to the API as an inclusive start and exclusive end. Generated client
files must be refreshed with `make client` after API changes.

Run the table and administration regression tests from the repository root.

```bash
make test-frontend ARGS="admin.spec.ts user-table.spec.ts"
```

## Generate Client

Keep `frontend/openapi.json` and `frontend/src/client/` as Git-ignored build
artifacts. Regenerate them after installing dependencies in a fresh checkout
or after pulling, switching branches, or editing code that changes the API.

### From the local backend

Run the generator from the repository root.

```bash
make client
```

Use `make check-openapi` from the root to compare the backend schema with the
snapshot without rewriting files. Run `make typecheck` to check the generated
SDK against the frontend, or `make check` to regenerate it and run the combined
repository checks.

### From a running API

To generate a client for an API that is already running, download its OpenAPI
schema (for example, `http://localhost:8000/api/v1/openapi.json`) and save it as
`frontend/openapi.json`. With the frontend dependencies installed, run this
command from `./frontend/`.

```bash
bun run generate-client
```

## Using a Remote API

Set `VITE_API_URL` to the remote API URL. For example, in `frontend/.env`:

```env
VITE_API_URL=https://api.my-domain.example.com
```

When you run the frontend, it will use that URL as the API base URL.

## End-to-End Testing With Playwright

From the repository root, generate the SDK and start the development services.
Run `make init-db` if the development database needs initialization. Start
Mailpit and check the [local email settings](../README.md#local-email-with-mailpit)
for the password recovery test. Install the matching Chromium browser once
and after each Playwright upgrade.

```bash
make install
make client
make infra
make init-db
docker compose up -d --wait mailpit
(cd frontend && bunx playwright install chromium)
make dev-backend
```

Run Playwright from a second terminal.

```bash
make test-frontend
make test-frontend ARGS="admin.spec.ts user-table.spec.ts"
make test-ui
```

Playwright starts or reuses Vite. Browser tests write to the development
database through the backend selected by `VITE_API_URL`. Keep that backend
running while the tests execute, and keep Mailpit running for password recovery.

HTML reports are saved in `playwright-report/`. JUnit XML, failure
screenshots, and traces are saved in `test-results/`. Run
`bunx playwright show-report` from `frontend/` to view the HTML report.

For Docker tests, run these commands from the repository root with the
development Compose services.

```bash
make client
docker compose up -d --build --wait backend mailpit
docker compose run --rm --build playwright
docker compose run --rm playwright bunx playwright test reset-password.spec.ts
```

The test container starts Vite and uses the Compose backend at
`http://backend:8000` and Mailpit at `http://mailpit:8025`. Docker tests use the
configured development database. Reports go to `playwright-report/` and
`test-results/` under `frontend/`.

## Removing The Frontend

If you are developing an API-only app and want to remove the frontend:

- Remove the `./frontend` directory.
- In `compose.yml`, remove the `frontend` service.
- In `compose.override.yml`, remove the `frontend` and `playwright` services.

Update the root Bun workspace, lockfile, Makefile targets, and documentation to
remove references to the frontend. Review `FRONTEND_HOST` and email links before
changing them: password recovery emails currently link to the frontend.

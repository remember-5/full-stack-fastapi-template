# Frontend Guidelines

Use Bun and keep TypeScript strict. Consult the workspace manifest for scripts
and dependency versions. [package.json](package.json)

Use `kebab-case` for ordinary source files, `PascalCase` for component exports,
and TanStack Router naming conventions for route files.

## Routing and Features

- Keep TanStack Router file routes in `src/routes`. Use them for guards,
  search validation, and page composition. Put screens, tables, dialogs,
  and forms in `src/features/<domain>`.
- Put protected pages under the `_authenticated` layout and use TanStack
  Router's `redirect` in `beforeLoad` for access checks.
  [Authentication guard](src/routes/_authenticated.tsx) ·
  [Admin guard](src/routes/_authenticated/admin.tsx)
- Edit and commit route files under `src/routes`. The TanStack Router Vite
  plugin regenerates the Git-ignored `src/routeTree.gen.ts` during development.
  Type checks and production builds also generate it automatically. Run
  `bun run generate-route-tree` from `frontend/` to regenerate it on demand.
  [Vite configuration](vite.config.ts) · [Frontend scripts](package.json)

## API and Authentication

- Use generated SDK functions and request/response types from `@/client`.
  Use the root `make client` workflow to refresh the SDK, then update the
  call sites. Unwrap Axios responses with `unwrapData` before passing data
  to the UI. [Generated API client](../AGENTS.md#generated-api-client) ·
  [API client helpers](src/lib/api-client.ts)
- Use TanStack Query for server state and local React state for ephemeral UI.
  Use stable resource-based query keys, include all request parameters in
  list query keys, and invalidate the affected keys after successful mutations.
  [User query keys](src/features/users/user-query-keys.ts)
- Reuse `src/components/controls/data-table` and keep columns and domain
  filters in the feature. For paginated APIs, filter and sort on the server.
  Use the API's filtered total as the pagination row count.
  [Users page](src/features/users/users-page.tsx) ·
  [Users table](src/features/users/users-table.tsx)
- Preserve the bearer-token flow and the `access_token` localStorage key
  through the auth controller and `useAuth`. Keep API URL and token setup in
  `src/main.tsx`. On 401, clear the token and current user cache and redirect
  to login with the return path. The protected route guard handles its own
  redirect during initial loading. Use shared query and mutation handlers
  for subsequent requests. On 403, preserve the session and show the error
  on the page or at the action. Skip automatic retries for 401 and 403.
  [Auth controller](src/features/auth/auth-controller.ts) ·
  [Auth hook](src/hooks/useAuth.ts) · [App setup](src/main.tsx)

## Components and Forms

- Reuse shadcn/ui and Radix primitives. Keep reusable controls in
  `src/components/controls` and shell or navigation changes in
  `src/components/app-shell`. Use Tailwind and the theme tokens in
  `src/index.css` for light and dark modes.
- Use React Hook Form for forms with validation, async submission, or multiple
  fields. Use Zod for client-side validation and generated request types for
  submission. Show pending state and surface validation and API errors near
  the action.
- Associate form controls with visible labels, give icon-only buttons
  accessible names, and preserve keyboard navigation. Make loading, empty,
  and error states understandable without relying on color alone.

## Verification

- Run `bun run lint` from `frontend/` for Biome checks. Run `bun run build`
  there when changes affect TypeScript, routes, imports, or build configuration.
- Run relevant Playwright specs for changes to auth, routing, settings, admin,
  forms, or other user-visible workflows. Use role and label locators and keep
  specs independent. Run a subset from the root with
  `make test-frontend ARGS="admin.spec.ts user-table.spec.ts"`.
- For host browser tests, configure the root `.env` with administrator
  credentials and Mailpit settings, initialize the development database, and
  keep the backend running. Start Mailpit for password recovery tests with
  `docker compose up -d --wait mailpit`. Install matching Chromium binaries
  with `bunx playwright install chromium` from `frontend/`. Playwright
  starts or reuses Vite unless `PLAYWRIGHT_BASE_URL` points to a running
  frontend. [Playwright configuration](playwright.config.ts) ·
  [Local services and Mailpit](../README.md#local-email-with-mailpit)
- For Docker browser tests, use `docker compose run --rm --build playwright`
  from the root with the development Compose services. Keep the Playwright
  package and browser image versions aligned. The image build consumes the
  generated SDK from the checkout. [Playwright Dockerfile](Dockerfile.playwright)

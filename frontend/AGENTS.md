# Frontend Guidelines

Use Bun and strict TypeScript. Run Make targets from the repository root and
workspace scripts from `frontend/`. Follow the [SDK workflow](../AGENTS.md#generated-api-client)
before starting Vite or running checks that import `@/client`.

## File boundaries

- Use `kebab-case` for source files and `PascalCase` for components. Follow
  TanStack Router file conventions in `src/routes`. Keep route guards, search
  validation and page composition there. Edit route sources, never the
  generated `src/routeTree.gen.ts`.
- Keep pages, forms, dialogs, query options and mutations in `src/features/<domain>`.
  Share controls through `src/components/controls` and navigation through
  `src/components/app-shell`. Reuse shadcn/ui, Radix and `src/index.css` theme tokens.
- Keep domain columns, filters and URL state out of the shared table. For
  paginated APIs, sort and filter on the server and use its filtered count.
  See [users](src/features/users/users-page.tsx) and [table state](src/features/users/user-table-state.ts).

## Session and data

- Put protected routes under `_authenticated`. Check access in `beforeLoad`
  and extend the [login return paths](src/features/auth/login-redirect.ts)
  when adding a destination. Never navigate to a raw redirect parameter.
- Use the [auth controller](src/features/auth/auth-controller.ts) for token
  changes, request cancellation and cache clearing. Keep SDK setup in
  [main.tsx](src/main.tsx). Share [currentUserQuery](src/features/auth/current-user.ts)
  between the [guard](src/routes/_authenticated.tsx) and [useAuth](src/features/auth/use-auth.ts).
- Follow the [401/403 contract](../AGENTS.md#authentication-and-authorization).
  Only a 401 for the current bearer token may expire the session. The guard
  redirects during initial loading; shared Query and Mutation handlers cover
  later requests. Do not retry 401 or 403 automatically.
- Use generated SDK functions and types. Pass query cancellation signals to
  the SDK and unwrap Axios responses with `unwrapData` before rendering.
  Include all request parameters in [list keys](src/features/users/user-query-keys.ts).
  Update or invalidate affected caches on success. Keep dialog closing and
  field errors in the submitting form's `mutate` callbacks, so a late response
  cannot change a reopened form.

## Forms and tests

- Use React Hook Form and Zod for validated forms. Reuse [user schemas](src/features/users/user-form-schema.ts)
  and submit only SDK request fields. Use [formErrorHandler and FormError](src/components/controls/form-error.tsx)
  for field and form errors. Show pending, empty and error states explicitly.
- Associate inputs with visible labels. Give icon buttons accessible names,
  support keyboard navigation and restore focus when dialogs close.
- Run `bun run lint` and, for TypeScript, route or build changes, `make build-frontend`.
  Run [Playwright](README.md#browser-tests) for affected workflows. Keep tests
  independent, prefer role and label locators, and assert application-driven
  navigation. Keep the [Playwright package](package.json) and [image](Dockerfile.playwright) aligned.

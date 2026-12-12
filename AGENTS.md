# Repository Guidelines

Read the workspace guide before editing files under that directory. The
workspace guide takes precedence there. [Backend](backend/AGENTS.md) ·
[Frontend](frontend/AGENTS.md)

## Authentication and Authorization

- Return 401 with a Bearer challenge for missing or invalid access tokens.
  The frontend clears the session and redirects to login with the return path.
- Return 403 for insufficient permissions. Keep the user signed in and show
  the permission error at the affected page or action.
- Cover both outcomes in backend API and frontend browser tests.

## Development and Verification

Run Make targets from the repository root. Use `make install` to install
dependencies and `make help` to list available targets. Create the root `.env`
from `.env.example` for local configuration and keep secrets in untracked files.

- Use `make infra` to start PostgreSQL for host development and tests. Use
  `make init-db` to migrate the development database and seed its administrator.
- For local email testing, start Mailpit with `docker compose up -d --wait mailpit`.
- Use `docker compose up -d` for the development stack. The Playwright service
  runs when explicitly selected or when the `test` profile is enabled.
- Stop the corresponding Compose service before starting a host server on the
  same port.
- Use `make check` to regenerate the API client before running lint, frontend
  type checks, and backend tests. For focused checks, use `make lint`,
  `make typecheck`, `make test-backend`, or `make check-openapi`. Use the
  workspace guides for production builds and browser tests.

## Generated API Client

`frontend/openapi.json` and `frontend/src/client/**` are Git-ignored generated
artifacts. Keep them out of commits and update them through the generator.
After installing dependencies, run `make client` from the repository root on
a fresh checkout or after pulling, switching branches, or editing code that
changes the backend API contract. Generate the artifacts before starting the
frontend or running a build or focused check that consumes the schema or SDK.
`make check-openapi` compares the local snapshot with the backend schema.
[SDK generator configuration](frontend/openapi-ts.config.ts)

## Database Migrations

Generate revisions on the host with `make migration MSG="describe change"`.
Compose Watch syncs files from the host to containers. Review the revision,
apply it with `make migrate` or `make migrate-docker`, and commit the verified
migration alongside the schema change.

## Commits and Pull Requests

Use focused, imperative commits with conventional prefixes such as `docs:` or
`refactor:`. Include the linked issue when applicable, verification commands,
screenshots for UI changes, and any migration or client regeneration notes in
the pull request.

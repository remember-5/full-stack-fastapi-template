# Repository Guidelines

Read the workspace guide before editing files under that directory. The
workspace guide takes precedence there. [Backend](backend/AGENTS.md) ·
[Frontend](frontend/AGENTS.md)

Preserve compatibility between backend authentication endpoints and the
frontend bearer-token flow unless the change explicitly redesigns it.

## Development and Verification

Run Make targets from the repository root. Use `make install` to install
dependencies and `make help` to list available targets. Create the root `.env`
from `.env.example` for local configuration and keep secrets in untracked files.

- Use `make infra` to start PostgreSQL and Mailpit for host development and
  tests. Use `make init-db` to migrate the development database and seed its
  administrator.
- Use `docker compose up -d` for the development stack. The Playwright service
  runs when explicitly selected or when the `test` profile is enabled.
- Stop the corresponding Compose service before starting a host server on the
  same port.
- Use `make check` for lint, frontend type checks, backend tests, and OpenAPI
  schema consistency. For focused checks, use `make lint`, `make typecheck`,
  `make test-backend`, or `make check-openapi`. Use the workspace guides for
  production builds and browser tests.

## Generated API Client

`frontend/openapi.json` and `frontend/src/client/**` are Git-ignored generated
artifacts. Keep them out of commits and update them through the generator.
After installing dependencies, run `make client` from the repository root
when either artifact is missing or the backend API contract changes. Do this
before checks or builds that consume the schema or SDK. `make check-openapi`
compares the local snapshot with the backend schema.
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

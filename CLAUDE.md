# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

This is an authorization proof-of-concept (`authz-poc`) repository. It's a
pedagogical SpiceDB demo: a document-sharing app whose permissions are
entirely externalized into SpiceDB.

## Architecture

* Uses docker compose to run everything locally
    * Runs a SpiceDB server (`authzed/spicedb`, gRPC on :50051)
    * Runs a one-shot `spicedb-bootstrap` container that `zed import`s
      `./spicedb/bootstrap.yaml` (schema + seed relationships)
    * For a schema UI, use the hosted playground at https://play.authzed.com
      (no public container image exists for `authzed/playground`)
* A Node.js server in `./authz-server`
    * Uses TypeScript (Express, `@authzed/authzed-node`)
    * Connects to the SpiceDB server over gRPC
    * Exposes a small REST surface used by the Next.js middleware:
      `POST /check`, `/lookup-resources`, `/lookup-subjects`, `/explain`
* A basic Next.js web application in `./app-server`
    * Written in TypeScript (Next.js 15 App Router)
    * Uses Azure Entra Application w/OIDC for authentication (Auth.js v5),
      with a dev credentials provider (`src/lib/users.ts`) as a local fallback
      when Entra env vars are blank
    * `src/middleware.ts` passes all non-asset requests through the authz
      server. Static assets are excluded via the `matcher` config, and
      `src/lib/route-policy.ts` maps each URL shape to a
      `(resource, permission)` tuple.

## Domain model (SpiceDB)

See `./spicedb/bootstrap.yaml` for the canonical schema. Summary:

- `user {}` — principals
- `group { member: user | group#member }` — nestable groups
- `organization { admin, member }` — anchors membership
- `folder { organization, owner, editor, viewer }` — inherits from org
- `document { folder, owner, editor, viewer }` — inherits from folder

Permissions on each: `manage ⊃ edit ⊃ view`. Documents inherit via
`folder->view/edit/manage` arrows; folders inherit via `organization->admin`.

## Commands

```bash
# Full stack
docker compose up --build

# Just SpiceDB + UI + bootstrap (useful while iterating on apps locally)
docker compose up --build spicedb spicedb-bootstrap spicedb-playground

# Re-seed SpiceDB after editing ./spicedb/bootstrap.yaml
docker compose up --build spicedb-bootstrap

# Wipe everything (kills in-memory SpiceDB data)
docker compose down -v

# Local dev (outside Docker; requires SpiceDB running in compose)
cd authz-server && npm install && npm run dev
cd app-server   && npm install && npm run dev

# Typecheck
cd authz-server && npm run typecheck
cd app-server   && npm run typecheck

# Poke authz-server by hand
curl -s localhost:4000/check -H 'content-type: application/json' -d '{
  "subject":    {"type":"user","id":"carol"},
  "resource":   {"type":"document","id":"launch-plan"},
  "permission": "edit"
}' | jq

# Poke SpiceDB directly with zed (brew install authzed/tap/zed)
zed context set local localhost:50051 "authz-poc-key" --insecure
zed permission check document:launch-plan edit user:carol
```

## Seed users (for dev picker and SpiceDB)

| id    | SpiceDB grants (summary)                                        |
|-------|-----------------------------------------------------------------|
| alice | org admin (god-mode)                                            |
| bob   | org member; eng-team → folder:engineering#editor                |
| carol | org member; folder:engineering#viewer; document:launch-plan#editor |
| dave  | org member; only sees folder:public-docs (org#member subject set) |
| eve   | not in org — everything denies                                  |

## Key design choices (so future edits stay coherent)

- **Explicit check API** (not URL-gateway): the Next.js middleware derives
  the `(resource, permission)` tuple itself from `src/lib/route-policy.ts`
  and calls `authz-server/check` with explicit values. The authz-server is
  a dumb SpiceDB wrapper and has no opinions about URLs.
- **Dev auth fallback**: Auth.js registers a "dev" Credentials provider only
  when `APP_ENV !== "production"`. The picker is also only rendered on
  `/signin` under the same condition. Entra is always registered if the
  `AUTH_MICROSOFT_ENTRA_ID_*` env vars are set.
- **SpiceDB subject = `spicedbUserId` on the session**. For dev users this
  is the user's seeded `id`. For Entra users it's derived from email
  local-part in the `jwt` callback (`src/auth.ts`).
- **In-memory SpiceDB datastore**. Everything resets on `docker compose
  down -v`. Swap `--datastore-engine=memory` in `docker-compose.yml` for a
  real datastore if you want persistence.

## Adding a new protected route

1. Add the page under `app-server/src/app/...`.
2. Add a rule to `app-server/src/lib/route-policy.ts` mapping the URL
   pattern to the `(resource, permission)` tuple SpiceDB should check.
3. If you need a new resource type / permission, edit
   `spicedb/bootstrap.yaml` and re-run `docker compose up --build
   spicedb-bootstrap`.

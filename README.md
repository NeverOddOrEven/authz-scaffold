# authz-poc — a pedagogical SpiceDB demo

A runnable, end-to-end authorization proof-of-concept that teaches the core
concepts of [SpiceDB](https://authzed.com/docs/spicedb/getting-started) through
a realistic document-sharing app.

```
┌──────────────┐  HTTP   ┌──────────────┐  gRPC   ┌────────────┐
│  Next.js app │ ──────▶ │  authz API   │ ──────▶ │   SpiceDB  │
│ (app-server) │         │(authz-server)│         │            │
└──────────────┘         └──────────────┘         └────────────┘
      ▲                                                 ▲
      │ Entra OIDC / dev picker                         │ play.authzed.com
      │                                                 │ (paste schema)
      user                                              schema + rels
```

## What you'll learn

By running and poking at this repo you'll see:

1. **How to model a real domain in SpiceDB** — users, groups, orgs, folders,
   documents with direct roles, group-based sharing, and parent-child
   permission inheritance.
2. **How to check permissions from an app** — gRPC client, `CheckPermission`,
   `LookupResources`, `LookupSubjects`.
3. **How to wire an edge-level authorizer** — a Next.js `middleware.ts` that
   derives `(subject, resource, permission)` from every request URL and asks
   a separate authz API whether to allow it.
4. **How identity flows through** — Azure Entra OIDC in production, a dev
   credentials provider locally, both mapping to the same SpiceDB subjects.

## Quick start

```bash
# 1. Bring up SpiceDB, the playground UI, authz-server, and app-server
docker compose up --build

# 2. Open things
# App:               http://localhost:3000
# authz-server:      http://localhost:4000/health
# SpiceDB gRPC:      localhost:50051  (preshared key: authz-poc-key)
# Schema playground: https://play.authzed.com  (paste spicedb/bootstrap.yaml's schema)
```

In dev mode the app shows a "Sign in as..." picker seeded with the same users
wired into SpiceDB. Pick different users to watch routes allow/deny
differently.

## The five seed users

| User   | Org role | Notable grants                                  |
|--------|----------|-------------------------------------------------|
| alice  | admin    | owns folder `engineering`; can do everything   |
| bob    | member   | editor on `engineering` via group `eng-team`   |
| carol  | member   | viewer on `engineering`; editor on one doc     |
| dave   | member   | only sees `public-docs` (org-wide viewer)      |
| eve    | —        | not in the org at all; everything denies       |

## The route map

| Route                                         | Permission checked                | Teaches                  |
|-----------------------------------------------|-----------------------------------|--------------------------|
| `/`                                           | —                                 | public route             |
| `/dashboard`                                  | session present                   | simple auth gate         |
| `/admin`                                      | `organization:acme#administer`    | role-style check         |
| `/folders/[fid]`                              | `folder:<fid>#view`               | direct relation check    |
| `/folders/[fid]/docs/[did]`                   | `document:<did>#view`             | **inherited** permission |
| `/folders/[fid]/docs/[did]/edit`              | `document:<did>#edit`             | per-permission variation |
| `/debug/whoami`                               | session present                   | shows computed perms     |

When a check denies, you're redirected to `/forbidden` which shows the exact
tuple that was asked — so you can cross-reference against the SpiceDB
playground to understand why.

## Repo layout

```
./spicedb/           # schema.zed + bootstrap.yaml (seed data)
./authz-server/      # Node/TS/Express — talks to SpiceDB, exposes /check
./app-server/        # Next.js 15 App Router — middleware calls /check
./docker-compose.yml # wires it all together
./CLAUDE.md          # working instructions for Claude Code
```

See each subdirectory's README for deeper details.

## Going deeper

1. Open https://play.authzed.com, paste the schema from
   `spicedb/bootstrap.yaml`, and add some assertions — e.g.
   `document:roadmap#view@user:carol`.
2. Poke `authz-server` directly:
   ```bash
   curl -s localhost:4000/check -H 'content-type: application/json' -d '{
     "subject":    {"type":"user","id":"alice"},
     "resource":   {"type":"document","id":"roadmap"},
     "permission": "edit"
   }' | jq
   ```
3. Edit `spicedb/bootstrap.yaml`, re-run the `spicedb-bootstrap` service, and
   watch the app's authorization change without touching app code. That's
   the whole point of externalized authz.

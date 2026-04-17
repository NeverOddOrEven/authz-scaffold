# app-server

Next.js 15 App Router demo. Every non-asset request passes through
`src/middleware.ts`, which derives a `(resource, permission)` tuple from
the URL and asks `authz-server` whether the signed-in user is allowed.

## Layout

```
src/
  auth.ts                       Auth.js v5 config (Entra + dev credentials)
  middleware.ts                 Per-request policy enforcement
  lib/
    users.ts                    Seeded users for the dev picker
    authz.ts                    Client for authz-server /check etc.
    data.ts                     Static catalog of folders/docs
    route-policy.ts             URL → (resource, permission) map
  app/
    layout.tsx                  Site chrome + nav
    page.tsx                    Public home
    signin/page.tsx             Dev picker + Entra button
    dashboard/page.tsx          Any authenticated user
    admin/page.tsx              organization:acme#administer
    folders/[folderId]/…        folder + doc views
    forbidden/page.tsx          Denial landing page
    debug/whoami/page.tsx       Full permission matrix for the current user
    api/auth/[...nextauth]/     Auth.js handlers
```

## Env

See `.env.example`. For dev you only need `AUTH_SECRET` — the app falls
through to the seeded-user picker when Entra vars are blank.

## Dev loop

```bash
cd app-server
npm install
npm run dev
# Requires authz-server + spicedb running (see root docker-compose.yml).
```

## The authorization contract

**Identity** — Auth.js puts a `spicedbUserId` on the session. It's the
`user:<id>` subject in SpiceDB. For dev users this is picked directly; for
Entra logins it's derived from the email local-part.

**Enforcement** — Middleware is the single choke-point. It:
1. Matches the path against `route-policy.ts`.
2. If the rule is `check`, POSTs to `authz-server/check`.
3. On deny, redirects to `/forbidden` with the failed tuple in the query
   string (so users can learn by reading the URL).

**Inside pages** — Pages can still call `check` / `lookupResources` /
`lookupSubjects` from `lib/authz.ts` to filter lists or hide buttons.
That's "render-time authorization". Middleware is "route-time
authorization". Both talk to the same authz-server.

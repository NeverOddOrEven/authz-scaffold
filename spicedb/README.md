# spicedb/

Everything SpiceDB needs to come up with the demo's schema and seed data.

## Files

- **`bootstrap.yaml`** — single source of truth. Contains the full schema
  (as a YAML literal) and every seed relationship. Loaded by the
  `spicedb-bootstrap` docker-compose service via `zed import`.

## Editing the schema

1. Edit `bootstrap.yaml`.
2. Re-run just the bootstrap step:
   ```bash
   docker compose up --build spicedb-bootstrap
   ```
   `zed import` is idempotent for schema (it just writes the new one) and
   for the relationships it uses CREATE semantics — so re-running is safe
   on a fresh SpiceDB. If you need to wipe, `docker compose down -v` first.

## Testing checks by hand

With the stack up, you can use `zed` or `curl` the authz-server. Quick zed
examples:

```bash
# install zed once: brew install authzed/tap/zed
zed context set local localhost:50051 "authz-poc-key" --insecure

# can carol edit the launch plan? (yes — direct doc-level grant)
zed permission check document:launch-plan edit user:carol

# can carol edit the roadmap? (no — only folder viewer)
zed permission check document:roadmap edit user:carol

# what resources can bob view? (everything in engineering + public-docs)
zed permission lookup-resources document view user:bob
```

## The mental model in one paragraph

SpiceDB stores a graph of `(resource, relation, subject)` tuples. A schema
declares which edges are allowed and defines *permissions* as computed
boolean expressions over those edges. When your app asks
`Check(document:X, view, user:Y)`, SpiceDB walks the graph using the
permission expression for `document.view` to decide yes/no. All the app
has to do is keep the graph up to date (add/remove relationships) and
ask `Check` at request time. That's it.

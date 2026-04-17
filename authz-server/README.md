# authz-server

Express REST wrapper around SpiceDB. The Next.js app calls `/check` from
its middleware on every request that isn't a static asset.

## Endpoints

| Method | Path               | Body                                                 | Returns                      |
|--------|--------------------|------------------------------------------------------|------------------------------|
| GET    | `/`                | —                                                    | endpoint index               |
| GET    | `/health`          | —                                                    | `{status:"ok"}`              |
| POST   | `/check`           | `{ resource, permission, subject }`                  | `{ allowed, permissionship }`|
| POST   | `/lookup-resources`| `{ resourceType, permission, subject }`              | `{ resources: string[] }`    |
| POST   | `/lookup-subjects` | `{ resource, permission, subjectType }`              | `{ subjects: string[] }`     |
| POST   | `/explain`         | same as `/check`                                     | check result + narrative     |

`resource` and `subject` are `{ type, id }` objects. `subject` may also
include `relation` to express a subject-set reference like `group:X#member`.

## Environment

| Var                 | Default            | Purpose                              |
|---------------------|--------------------|--------------------------------------|
| `PORT`              | `4000`             | HTTP port                            |
| `SPICEDB_ENDPOINT`  | `localhost:50051`  | SpiceDB gRPC endpoint                |
| `SPICEDB_TOKEN`     | `authz-poc-key`    | SpiceDB preshared key                |
| `SPICEDB_INSECURE`  | `true`             | Use plaintext gRPC (dev only)        |

## Dev

```bash
cd authz-server
npm install
npm run dev       # tsx watch, picks up SPICEDB_* from env
```

With docker-compose running, SpiceDB is at `localhost:50051` from the host.

## Why a wrapper at all?

You could have the Next.js app call SpiceDB directly over gRPC. The wrapper
exists because:

1. **Separation** — it's easier to reason about a HTTP service with a tiny
   schema than to embed gRPC in a web app's middleware.
2. **A single policy surface** — future policies that aren't just SpiceDB
   checks (rate limits, feature flags, legal holds) can be composed here
   without touching the app.
3. **Demo friendliness** — you can curl these endpoints. SpiceDB gRPC
   requires `grpcurl` or `zed` to poke manually.

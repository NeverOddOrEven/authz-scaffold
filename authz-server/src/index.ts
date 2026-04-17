// authz-server — Express REST wrapper around SpiceDB.
//
// The Next.js app in ../app-server calls POST /check on every request from
// its middleware. This service has no business logic of its own: it just
// translates a tidy JSON body into the equivalent SpiceDB gRPC call.
//
// Keeping this layer thin is deliberate — the mapping of "URL → tuple" lives
// in the app, so the authz policy itself stays a pure function of SpiceDB's
// graph. If you wanted to centralize that mapping here, you'd add a route
// table and a POST /authorize that takes `{ method, path, subject }`.

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import morgan from "morgan";
import { z } from "zod";
import { SpiceDbClient } from "./spicedb";

const PORT = Number(process.env.PORT ?? 4000);
const SPICEDB_ENDPOINT = process.env.SPICEDB_ENDPOINT ?? "localhost:50051";
const SPICEDB_TOKEN = process.env.SPICEDB_TOKEN ?? "authz-poc-key";
const SPICEDB_INSECURE = (process.env.SPICEDB_INSECURE ?? "true") === "true";

const spicedb = new SpiceDbClient(SPICEDB_ENDPOINT, SPICEDB_TOKEN, SPICEDB_INSECURE);

const app = express();
app.use(express.json());
app.use(cors());
app.use(morgan("tiny"));

// ── Schemas ──────────────────────────────────────────────────────────
const ObjectRef = z.object({
  type: z.string().min(1),
  id: z.string().min(1),
});
const SubjectRef = ObjectRef.extend({
  relation: z.string().optional(),
});

const CheckBody = z.object({
  resource: ObjectRef,
  permission: z.string().min(1),
  subject: SubjectRef,
});

const LookupResourcesBody = z.object({
  resourceType: z.string().min(1),
  permission: z.string().min(1),
  subject: SubjectRef,
});

const LookupSubjectsBody = z.object({
  resource: ObjectRef,
  permission: z.string().min(1),
  subjectType: z.string().min(1),
});

// ── Helpers ──────────────────────────────────────────────────────────
function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  req: Request,
  res: Response
): z.infer<T> | null {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "bad_request", issues: parsed.error.issues });
    return null;
  }
  return parsed.data;
}

// ── Routes ───────────────────────────────────────────────────────────

app.get("/", (_req, res) => {
  res.json({
    service: "authz-server",
    spicedb: SPICEDB_ENDPOINT,
    endpoints: {
      "GET  /health": "liveness",
      "POST /check": "{ resource, permission, subject } → { allowed }",
      "POST /lookup-resources":
        "{ resourceType, permission, subject } → { resources: string[] }",
      "POST /lookup-subjects":
        "{ resource, permission, subjectType } → { subjects: string[] }",
      "POST /explain":
        "same body as /check, returns a human-readable narrative for teaching",
    },
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/check", async (req, res, next) => {
  const body = parseBody(CheckBody, req, res);
  if (!body) return;
  try {
    const result = await spicedb.check(body);
    res.json({
      allowed: result.allowed,
      permissionship: result.permissionship,
      resource: body.resource,
      permission: body.permission,
      subject: body.subject,
    });
  } catch (err) {
    next(err);
  }
});

app.post("/lookup-resources", async (req, res, next) => {
  const body = parseBody(LookupResourcesBody, req, res);
  if (!body) return;
  try {
    const resources = await spicedb.lookupResources(body);
    res.json({ resources });
  } catch (err) {
    next(err);
  }
});

app.post("/lookup-subjects", async (req, res, next) => {
  const body = parseBody(LookupSubjectsBody, req, res);
  if (!body) return;
  try {
    const subjects = await spicedb.lookupSubjects(body);
    res.json({ subjects });
  } catch (err) {
    next(err);
  }
});

// /explain is /check + a human-readable narrative. It's here purely to make
// the demo easier to reason about while learning. Real authz APIs wouldn't
// ship this (it leaks the internal tuple shape).
app.post("/explain", async (req, res, next) => {
  const body = parseBody(CheckBody, req, res);
  if (!body) return;
  try {
    const result = await spicedb.check(body);
    const { subject, resource, permission } = body;
    const subj = `${subject.type}:${subject.id}${subject.relation ? "#" + subject.relation : ""}`;
    const narrative = [
      `Asked SpiceDB: does ${subj} have permission "${permission}" on ${resource.type}:${resource.id}?`,
      `SpiceDB answered: ${result.permissionship} (${result.allowed ? "ALLOW" : "DENY"}).`,
      `Under the hood, this walks the permission expression for ${resource.type}.${permission} in the schema — unions, arrows to parents, and all — to determine whether any path from subject to resource satisfies the expression.`,
    ].join("\n");
    res.json({ ...result, request: body, narrative });
  } catch (err) {
    next(err);
  }
});

// ── Error handler ────────────────────────────────────────────────────
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[authz-server] error:", err);
  const message = err instanceof Error ? err.message : "internal error";
  res.status(502).json({ error: "spicedb_error", message });
});

app.listen(PORT, () => {
  console.log(
    `[authz-server] listening on :${PORT} → SpiceDB ${SPICEDB_ENDPOINT} (insecure=${SPICEDB_INSECURE})`
  );
});

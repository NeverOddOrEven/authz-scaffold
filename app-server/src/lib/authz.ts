// Client for the authz-server REST API. Used from middleware (edge-safe
// fetch) and server components alike.

export interface ObjectRef {
  type: string;
  id: string;
}

export interface SubjectRef extends ObjectRef {
  relation?: string;
}

export interface CheckRequest {
  resource: ObjectRef;
  permission: string;
  subject: SubjectRef;
}

export interface CheckResponse {
  allowed: boolean;
  permissionship: string;
  resource: ObjectRef;
  permission: string;
  subject: SubjectRef;
}

const AUTHZ_SERVER_URL = process.env.AUTHZ_SERVER_URL ?? "http://localhost:4000";

/** Single permission check — "can <subject> do <permission> on <resource>?" */
export async function check(req: CheckRequest): Promise<boolean> {
  const res = await fetch(`${AUTHZ_SERVER_URL}/check`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(req),
    // Never cache authz decisions.
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`authz-server /check failed: ${res.status} ${await res.text()}`);
  }
  const json = (await res.json()) as CheckResponse;
  return json.allowed;
}

/** Returns the IDs of resources of a given type the subject has permission on. */
export async function lookupResources(args: {
  resourceType: string;
  permission: string;
  subject: SubjectRef;
}): Promise<string[]> {
  const res = await fetch(`${AUTHZ_SERVER_URL}/lookup-resources`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`authz-server /lookup-resources failed: ${res.status}`);
  }
  const json = (await res.json()) as { resources: string[] };
  return json.resources;
}

/** Returns the subject IDs that have permission on a specific resource. */
export async function lookupSubjects(args: {
  resource: ObjectRef;
  permission: string;
  subjectType: string;
}): Promise<string[]> {
  const res = await fetch(`${AUTHZ_SERVER_URL}/lookup-subjects`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`authz-server /lookup-subjects failed: ${res.status}`);
  }
  const json = (await res.json()) as { subjects: string[] };
  return json.subjects;
}

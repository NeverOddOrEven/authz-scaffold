// The "policy map" used by middleware.
//
// This is where URL shape meets SpiceDB tuple. It's intentionally a dumb,
// ordered list of patterns with a little matcher — no magic, easy to audit.
//
// Add a new protected route by appending a rule. The middleware walks these
// in order; the first match wins. If nothing matches, the fallback rule at
// the bottom requires an authenticated session (fail-closed).

export interface ObjectRef {
  type: string;
  id: string;
}

export type RouteRule =
  | { kind: "public" }
  | { kind: "authenticated" }
  | {
      kind: "check";
      resource: (params: Record<string, string>) => ObjectRef;
      permission: string;
    };

interface RouteEntry {
  pattern: RegExp;
  paramNames: string[];
  rule: RouteRule;
}

// `/` (home) and `/signin` / `/forbidden` must be reachable without a session
// or the user can never get anywhere.
const routes: RouteEntry[] = [
  { pattern: /^\/$/, paramNames: [], rule: { kind: "public" } },
  { pattern: /^\/signin(?:\/.*)?$/, paramNames: [], rule: { kind: "public" } },
  { pattern: /^\/forbidden$/, paramNames: [], rule: { kind: "public" } },
  // Auth.js handlers must bypass the policy or they can't sign anyone in.
  { pattern: /^\/api\/auth(?:\/.*)?$/, paramNames: [], rule: { kind: "public" } },

  { pattern: /^\/dashboard$/, paramNames: [], rule: { kind: "authenticated" } },
  { pattern: /^\/debug\/whoami$/, paramNames: [], rule: { kind: "authenticated" } },

  // Admin area: gated on the org-level `administer` permission.
  {
    pattern: /^\/admin(?:\/.*)?$/,
    paramNames: [],
    rule: {
      kind: "check",
      resource: () => ({ type: "organization", id: "acme" }),
      permission: "administer",
    },
  },

  // Folder detail — folder:<id>#view
  {
    pattern: /^\/folders\/([^/]+)\/?$/,
    paramNames: ["folderId"],
    rule: {
      kind: "check",
      resource: (p) => ({ type: "folder", id: p.folderId! }),
      permission: "view",
    },
  },

  // Document view — document:<did>#view (inherits from parent folder).
  {
    pattern: /^\/folders\/([^/]+)\/docs\/([^/]+)\/?$/,
    paramNames: ["folderId", "docId"],
    rule: {
      kind: "check",
      resource: (p) => ({ type: "document", id: p.docId! }),
      permission: "view",
    },
  },

  // Document edit — same doc, different permission. This is where the
  // "carol can view roadmap but only edit launch-plan" story lives.
  {
    pattern: /^\/folders\/([^/]+)\/docs\/([^/]+)\/edit\/?$/,
    paramNames: ["folderId", "docId"],
    rule: {
      kind: "check",
      resource: (p) => ({ type: "document", id: p.docId! }),
      permission: "edit",
    },
  },
];

export interface MatchedRoute {
  rule: RouteRule;
  params: Record<string, string>;
}

export function matchRoute(pathname: string): MatchedRoute {
  for (const entry of routes) {
    const m = entry.pattern.exec(pathname);
    if (m) {
      const params: Record<string, string> = {};
      entry.paramNames.forEach((name, i) => {
        params[name] = decodeURIComponent(m[i + 1] ?? "");
      });
      return { rule: entry.rule, params };
    }
  }
  // Fallback: require a session for any path we haven't classified.
  return { rule: { kind: "authenticated" }, params: {} };
}

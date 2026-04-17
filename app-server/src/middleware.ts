// Every non-asset request to the app passes through here.
//
// The flow is:
//
//   1. Classify the URL via `matchRoute` into one of:
//        public         — let it through without checks
//        authenticated  — require a session, no permission check
//        check          — require a session AND ask authz-server to confirm
//                         the derived (resource, permission) tuple
//
//   2. For `check` rules, POST to authz-server `/check`. If it returns
//      `allowed: true` we continue; otherwise we redirect to /forbidden with
//      the denied tuple in the query string so the page can explain what
//      was asked and why it was denied.
//
// This file is the "policy enforcement point" in authz parlance. The "policy
// decision point" is authz-server + SpiceDB. Keeping them separate means the
// app can evolve its routes freely without touching authorization code.

import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { matchRoute } from "@/lib/route-policy";

const AUTHZ_SERVER_URL = process.env.AUTHZ_SERVER_URL ?? "http://localhost:4000";

export default auth(async (req) => {
  const pathname = req.nextUrl.pathname;
  const { rule, params } = matchRoute(pathname);

  if (rule.kind === "public") {
    return NextResponse.next();
  }

  const subjectId = req.auth?.user?.spicedbUserId;
  if (!subjectId) {
    const signIn = new URL("/signin", req.url);
    signIn.searchParams.set("next", pathname);
    return NextResponse.redirect(signIn);
  }

  if (rule.kind === "authenticated") {
    return NextResponse.next();
  }

  // rule.kind === "check"
  const resource = rule.resource(params);
  const permission = rule.permission;

  let allowed = false;
  try {
    const res = await fetch(`${AUTHZ_SERVER_URL}/check`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        resource,
        permission,
        subject: { type: "user", id: subjectId },
      }),
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as { allowed: boolean };
      allowed = !!json.allowed;
    }
  } catch (err) {
    // Fail closed. A pedagogical demo gets to be dramatic about this.
    console.error("[middleware] authz-server unreachable:", err);
    allowed = false;
  }

  if (allowed) {
    return NextResponse.next();
  }

  const forbidden = new URL("/forbidden", req.url);
  forbidden.searchParams.set("resource", `${resource.type}:${resource.id}`);
  forbidden.searchParams.set("permission", permission);
  forbidden.searchParams.set("subject", `user:${subjectId}`);
  forbidden.searchParams.set("path", pathname);
  return NextResponse.redirect(forbidden);
});

// Exclude static assets (anything with a file extension) and Next.js internals.
// Matches every *page-like* route, including the Auth.js API routes — which
// route-policy.ts then marks as `public` so they pass through.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};

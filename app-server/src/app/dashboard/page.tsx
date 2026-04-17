import Link from "next/link";
import { auth } from "@/auth";
import { lookupResources } from "@/lib/authz";
import { FOLDERS, findFolder } from "@/lib/data";

export default async function DashboardPage() {
  const session = await auth();
  const sid = session!.user!.spicedbUserId!;

  // Ask SpiceDB which folders this user can view. This is LookupResources —
  // a single RPC that returns IDs instead of checking one folder at a time.
  const viewableFolders = await lookupResources({
    resourceType: "folder",
    permission: "view",
    subject: { type: "user", id: sid },
  });

  const viewableDocs = await lookupResources({
    resourceType: "document",
    permission: "view",
    subject: { type: "user", id: sid },
  });

  const editableDocs = await lookupResources({
    resourceType: "document",
    permission: "edit",
    subject: { type: "user", id: sid },
  });

  return (
    <>
      <h1>Dashboard</h1>
      <p className="lede">
        Signed in as <code>user:{sid}</code>. This page is gated only by the
        presence of a session — every authenticated user can see it. The
        content below, however, is filtered by <em>LookupResources</em>.
      </p>

      <h2>Folders you can view</h2>
      {viewableFolders.length === 0 ? (
        <p>None.</p>
      ) : (
        <div className="grid">
          {viewableFolders.map((id) => {
            const f = findFolder(id);
            return (
              <Link key={id} href={`/folders/${id}`} className="card">
                <div className="label">
                  <strong>{f?.name ?? id}</strong>{" "}
                  <span className="pill mono">folder:{id}</span>
                </div>
                <div className="blurb">{f?.description}</div>
              </Link>
            );
          })}
        </div>
      )}

      <h2>Documents you can view</h2>
      <p>
        <span className="pill mono">
          {viewableDocs.length} visible · {editableDocs.length} editable
        </span>
      </p>
      {viewableDocs.length === 0 ? (
        <p>None.</p>
      ) : (
        <ul>
          {viewableDocs.map((id) => {
            const editable = editableDocs.includes(id);
            return (
              <li key={id}>
                <code>document:{id}</code>{" "}
                <span className={`pill ${editable ? "allow" : ""}`}>
                  {editable ? "edit" : "view"}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <h2>Try this</h2>
      <ul>
        <li>
          Sign out and sign in as a different user — the lists change without
          any app-side filtering logic, just because SpiceDB returns different
          answers.
        </li>
        <li>
          Compare this page's answers to{" "}
          <Link href="/debug/whoami">/debug/whoami</Link>, which uses{" "}
          <em>CheckPermission</em> instead.
        </li>
      </ul>
    </>
  );
}

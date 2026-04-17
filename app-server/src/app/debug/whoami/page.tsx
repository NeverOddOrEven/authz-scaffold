import { auth } from "@/auth";
import { check, lookupResources } from "@/lib/authz";

// Resources we want to show a permission matrix for. Edit this list to
// teach different things.
const RESOURCES: Array<{ type: string; id: string; perms: string[] }> = [
  { type: "organization", id: "acme", perms: ["administer", "view"] },
  { type: "folder", id: "engineering", perms: ["manage", "edit", "view"] },
  { type: "folder", id: "public-docs", perms: ["manage", "edit", "view"] },
  { type: "document", id: "roadmap", perms: ["manage", "edit", "view"] },
  { type: "document", id: "launch-plan", perms: ["manage", "edit", "view"] },
  { type: "document", id: "handbook", perms: ["manage", "edit", "view"] },
];

export default async function WhoAmIPage() {
  const session = await auth();
  const sid = session!.user!.spicedbUserId!;

  // Fire all per-permission checks in parallel.
  const checks = await Promise.all(
    RESOURCES.flatMap((r) =>
      r.perms.map(async (permission) => ({
        resource: `${r.type}:${r.id}`,
        permission,
        allowed: await check({
          resource: { type: r.type, id: r.id },
          permission,
          subject: { type: "user", id: sid },
        }),
      }))
    )
  );

  const [folders, documents] = await Promise.all([
    lookupResources({
      resourceType: "folder",
      permission: "view",
      subject: { type: "user", id: sid },
    }),
    lookupResources({
      resourceType: "document",
      permission: "view",
      subject: { type: "user", id: sid },
    }),
  ]);

  return (
    <>
      <h1>whoami</h1>
      <p className="lede">
        Session: <code>{session!.user!.email ?? "—"}</code> ·{" "}
        <code>user:{sid}</code>
      </p>

      <h2>Permission matrix (CheckPermission)</h2>
      <table className="checks">
        <thead>
          <tr>
            <th>resource</th>
            <th>permission</th>
            <th>result</th>
          </tr>
        </thead>
        <tbody>
          {checks.map((c, i) => (
            <tr key={i}>
              <td className="mono">{c.resource}</td>
              <td className="mono">{c.permission}</td>
              <td>
                <span className={`pill ${c.allowed ? "allow" : "deny"}`}>
                  {c.allowed ? "ALLOW" : "DENY"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Visible folders (LookupResources)</h2>
      <p className="mono">
        {folders.length ? folders.map((id) => `folder:${id}`).join(" · ") : "— none —"}
      </p>

      <h2>Visible documents (LookupResources)</h2>
      <p className="mono">
        {documents.length ? documents.map((id) => `document:${id}`).join(" · ") : "— none —"}
      </p>

      <h2>Teaching notes</h2>
      <ul>
        <li>
          <strong>CheckPermission</strong> (top table): one call per cell.
          Expensive if you have many resources to render; cheap per call.
        </li>
        <li>
          <strong>LookupResources</strong> (bottom lists): one streaming call,
          returns every resource of a type the subject has access to. Use it
          when building filtered lists.
        </li>
        <li>
          Permissions flow downward via schema unions: <code>manage ⊂ edit ⊂ view</code>.
          If someone has <code>edit</code> they implicitly have <code>view</code>.
        </li>
      </ul>
    </>
  );
}

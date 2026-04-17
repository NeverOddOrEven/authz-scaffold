import { lookupSubjects } from "@/lib/authz";

export default async function AdminPage() {
  // If you got here, the middleware already confirmed that your session has
  // `organization:acme#administer`. The page itself is free to just render.
  const admins = await lookupSubjects({
    resource: { type: "organization", id: "acme" },
    permission: "administer",
    subjectType: "user",
  });

  const members = await lookupSubjects({
    resource: { type: "organization", id: "acme" },
    permission: "view",
    subjectType: "user",
  });

  return (
    <>
      <h1>Admin</h1>
      <p className="lede">
        This route is gated by <code>organization:acme#administer</code>. The
        middleware rejected everyone else before they got here.
      </p>

      <h2>Org administrators</h2>
      <ul>
        {admins.map((id) => (
          <li key={id}>
            <code>user:{id}</code>
          </li>
        ))}
      </ul>

      <h2>Org members (can view)</h2>
      <ul>
        {members.map((id) => (
          <li key={id}>
            <code>user:{id}</code>
          </li>
        ))}
      </ul>

      <h2>What happens under the hood</h2>
      <p>
        The middleware mapped <code>/admin</code> to the tuple{" "}
        <code>organization:acme#administer</code>, then called{" "}
        <code>authz-server POST /check</code>. Admins (alice) pass; anyone
        else gets redirected to <code>/forbidden</code>.
      </p>
      <p>
        The two lists above come from <em>LookupSubjects</em> — SpiceDB's
        answer to "who has permission X on resource Y?". That's the query
        you'd use to render a "team members" page.
      </p>
    </>
  );
}

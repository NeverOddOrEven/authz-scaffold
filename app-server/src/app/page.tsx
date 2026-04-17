import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <h1>authz-poc</h1>
      <p className="lede">
        A pedagogical SpiceDB demo. Everything on this site except this page
        is gated by a permission check against a real SpiceDB instance.
      </p>

      <h2>Try this</h2>
      <ol>
        <li>
          <Link href="/signin">Sign in</Link> as one of the seeded users
          (alice, bob, carol, dave, or eve).
        </li>
        <li>
          Click around: <Link href="/folders/engineering">engineering</Link>,{" "}
          <Link href="/folders/public-docs">public-docs</Link>,{" "}
          <Link href="/admin">admin</Link>.
        </li>
        <li>
          Note which routes load and which redirect to <code>/forbidden</code>.
          Compare against the seed data in{" "}
          <code>spicedb/bootstrap.yaml</code>.
        </li>
        <li>
          Visit <Link href="/debug/whoami">/debug/whoami</Link> to see your
          computed permissions across every interesting resource.
        </li>
      </ol>

      <h2>How the authorization is structured</h2>
      <ul>
        <li>
          A Next.js <code>middleware.ts</code> intercepts every non-asset
          request, derives a <code>(resource, permission)</code> tuple from
          the URL, and POSTs it to <code>authz-server</code> alongside the
          session user.
        </li>
        <li>
          <code>authz-server</code> is a thin Express app that translates that
          into a SpiceDB <code>CheckPermission</code> gRPC call.
        </li>
        <li>
          SpiceDB evaluates the permission expression from the schema — doing
          the group-member walks and folder→document arrows — and returns
          allow/deny.
        </li>
      </ul>

      <h2>Who sees what</h2>
      <table className="checks">
        <thead>
          <tr>
            <th>user</th>
            <th>engineering folder</th>
            <th>public-docs folder</th>
            <th>admin area</th>
          </tr>
        </thead>
        <tbody>
          <tr><td className="mono">alice</td><td>manage</td><td>manage</td><td>✓</td></tr>
          <tr><td className="mono">bob</td><td>edit (via eng-team)</td><td>view</td><td>✗</td></tr>
          <tr><td className="mono">carol</td><td>view</td><td>view</td><td>✗</td></tr>
          <tr><td className="mono">dave</td><td>✗</td><td>view</td><td>✗</td></tr>
          <tr><td className="mono">eve</td><td>✗</td><td>✗</td><td>✗</td></tr>
        </tbody>
      </table>
    </>
  );
}

import Link from "next/link";

export default async function ForbiddenPage({
  searchParams,
}: {
  searchParams: Promise<{
    resource?: string;
    permission?: string;
    subject?: string;
    path?: string;
  }>;
}) {
  const { resource, permission, subject, path } = await searchParams;

  return (
    <>
      <h1>Forbidden</h1>
      <p className="lede">
        The middleware asked <code>authz-server</code> to check a permission
        and SpiceDB returned <code>NO_PERMISSION</code>.
      </p>

      <div className="card">
        <table className="checks">
          <tbody>
            <tr>
              <th>path</th>
              <td className="mono">{path ?? "?"}</td>
            </tr>
            <tr>
              <th>subject</th>
              <td className="mono">{subject ?? "?"}</td>
            </tr>
            <tr>
              <th>permission</th>
              <td className="mono">{permission ?? "?"}</td>
            </tr>
            <tr>
              <th>resource</th>
              <td className="mono">{resource ?? "?"}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>What to do</h2>
      <ul>
        <li>
          If this denial looks wrong, open{" "}
          <a href="http://localhost:8080" target="_blank" rel="noreferrer">
            the SpiceDB playground
          </a>{" "}
          and paste the schema from <code>spicedb/bootstrap.yaml</code>, then
          re-run the check there.
        </li>
        <li>
          Sign in as a different user from{" "}
          <Link href="/signin">/signin</Link>. Alice is the god-mode admin —
          she'll always allow.
        </li>
        <li>
          Add the missing relationship in <code>spicedb/bootstrap.yaml</code>{" "}
          and re-run <code>docker compose up --build spicedb-bootstrap</code>.
        </li>
      </ul>
    </>
  );
}

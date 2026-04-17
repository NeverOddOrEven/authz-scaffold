import Link from "next/link";
import { notFound } from "next/navigation";
import { findDocument, findFolder } from "@/lib/data";

export default async function DocumentEditPage({
  params,
}: {
  params: Promise<{ folderId: string; docId: string }>;
}) {
  const { folderId, docId } = await params;
  const doc = findDocument(docId);
  if (!doc || doc.folderId !== folderId) notFound();
  const folder = findFolder(folderId);

  return (
    <>
      <p className="lede">
        <Link href={`/folders/${folderId}/docs/${doc.id}`}>
          ← back to {doc.title}
        </Link>
      </p>
      <h1>
        Editing {doc.title}{" "}
        <span className="pill accent mono">document:{doc.id}#edit</span>
      </h1>
      <p className="lede">
        The middleware already confirmed your session has{" "}
        <code>document:{doc.id}#edit</code>. If you got here, SpiceDB said yes.
      </p>

      <form>
        <textarea
          defaultValue={doc.body}
          rows={10}
          style={{
            width: "100%",
            fontFamily: "inherit",
            fontSize: "1rem",
            padding: "0.75rem",
            border: "1px solid var(--border)",
            borderRadius: 6,
          }}
        />
        <button type="button" style={{ marginTop: "0.75rem" }}>
          Save (pretend)
        </button>
      </form>

      <p className="lede" style={{ marginTop: "2rem" }}>
        Folder: <code>folder:{folder?.id}</code>. This route teaches that the
        same resource can surface different permissions — <code>#view</code>{" "}
        gets you the reader view, <code>#edit</code> gets you here.
      </p>
    </>
  );
}

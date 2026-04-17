import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { check } from "@/lib/authz";
import { findDocument, findFolder } from "@/lib/data";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ folderId: string; docId: string }>;
}) {
  const { folderId, docId } = await params;
  const doc = findDocument(docId);
  if (!doc || doc.folderId !== folderId) notFound();
  const folder = findFolder(folderId);

  const session = await auth();
  const sid = session!.user!.spicedbUserId!;

  // Secondary check — can this user *edit*? Used to show/hide the button.
  const canEdit = await check({
    resource: { type: "document", id: doc.id },
    permission: "edit",
    subject: { type: "user", id: sid },
  });

  return (
    <>
      <p className="lede">
        <Link href={`/folders/${folderId}`}>← {folder?.name}</Link>
      </p>
      <h1>
        {doc.title}{" "}
        <span className="pill mono">document:{doc.id}</span>
      </h1>
      <p>{doc.body}</p>

      <h2>What the middleware checked</h2>
      <pre>
        POST /check {"{"}
        {"\n  "}resource:   {"{"} type: "document", id: "{doc.id}" {"}"}
        {"\n  "}permission: "view"
        {"\n  "}subject:    {"{"} type: "user", id: "{sid}" {"}"}
        {"\n"}{"}"}
      </pre>
      <p className="lede">
        <code>document.view</code> resolves via{" "}
        <code>edit + viewer + folder-&gt;view</code> in the schema — that's
        how this doc inherits the folder's visibility.
      </p>

      <h2>Edit</h2>
      {canEdit ? (
        <Link className="btn" href={`/folders/${folderId}/docs/${doc.id}/edit`}>
          Open in editor
        </Link>
      ) : (
        <span className="pill deny">
          edit denied for user:{sid} on document:{doc.id}
        </span>
      )}
    </>
  );
}

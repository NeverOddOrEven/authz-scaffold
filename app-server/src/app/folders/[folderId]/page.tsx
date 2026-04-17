import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { check } from "@/lib/authz";
import { findFolder, documentsInFolder } from "@/lib/data";

export default async function FolderPage({
  params,
}: {
  params: Promise<{ folderId: string }>;
}) {
  const { folderId } = await params;
  const folder = findFolder(folderId);
  if (!folder) notFound();

  const session = await auth();
  const sid = session!.user!.spicedbUserId!;

  const docs = documentsInFolder(folder.id);

  // Per-document check so we can render badges. The middleware only
  // confirmed the *folder* was viewable — a doc can still be denied if it
  // had an exclusion (not in this demo, but the pattern generalizes).
  const docAccess = await Promise.all(
    docs.map(async (doc) => {
      const [canView, canEdit] = await Promise.all([
        check({
          resource: { type: "document", id: doc.id },
          permission: "view",
          subject: { type: "user", id: sid },
        }),
        check({
          resource: { type: "document", id: doc.id },
          permission: "edit",
          subject: { type: "user", id: sid },
        }),
      ]);
      return { doc, canView, canEdit };
    })
  );

  return (
    <>
      <h1>
        {folder.name}{" "}
        <span className="pill mono">folder:{folder.id}</span>
      </h1>
      <p className="lede">{folder.description}</p>

      <h2>Documents</h2>
      <div className="grid">
        {docAccess.map(({ doc, canView, canEdit }) => (
          <div key={doc.id} className="card">
            <div>
              <strong>{doc.title}</strong>{" "}
              <span className="pill mono">document:{doc.id}</span>
            </div>
            <div style={{ marginTop: "0.5rem" }}>
              {canView ? (
                <Link href={`/folders/${folder.id}/docs/${doc.id}`}>view</Link>
              ) : (
                <span className="pill deny">view denied</span>
              )}
              {" · "}
              {canEdit ? (
                <Link href={`/folders/${folder.id}/docs/${doc.id}/edit`}>
                  edit
                </Link>
              ) : (
                <span className="pill deny">edit denied</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

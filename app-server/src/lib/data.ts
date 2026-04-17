// An in-memory "catalog" of folders and documents so pages have something to
// render. This is pure data, no authorization logic. Permissions are always
// asked of SpiceDB — this catalog just tells the UI what exists.

export interface Folder {
  id: string;
  name: string;
  description: string;
}

export interface Document {
  id: string;
  folderId: string;
  title: string;
  body: string;
}

export const FOLDERS: Folder[] = [
  {
    id: "engineering",
    name: "Engineering",
    description:
      "Private folder — owner alice, editor via group eng-team, direct viewer carol.",
  },
  {
    id: "public-docs",
    name: "Public Docs",
    description:
      "Visible to every member of organization:acme via an organization#member subject set.",
  },
];

export const DOCUMENTS: Document[] = [
  {
    id: "roadmap",
    folderId: "engineering",
    title: "2026 Engineering Roadmap",
    body: "Themes: consolidate identity stack, sunset legacy gateway, ship authz-poc v1.",
  },
  {
    id: "launch-plan",
    folderId: "engineering",
    title: "Launch Plan",
    body:
      "Phase 1: internal preview. Phase 2: beta to design partners. Phase 3: GA. " +
      "Carol has a direct editor grant on this doc — she can edit this even though " +
      "she's only a viewer on the folder.",
  },
  {
    id: "handbook",
    folderId: "public-docs",
    title: "Employee Handbook",
    body: "Welcome to Acme. Hours, benefits, and our approach to remote work.",
  },
  {
    id: "press-release",
    folderId: "public-docs",
    title: "Press Release — Series B",
    body: "Acme announces a $42M Series B to accelerate product-led growth.",
  },
];

export function findFolder(id: string): Folder | undefined {
  return FOLDERS.find((f) => f.id === id);
}

export function findDocument(id: string): Document | undefined {
  return DOCUMENTS.find((d) => d.id === id);
}

export function documentsInFolder(folderId: string): Document[] {
  return DOCUMENTS.filter((d) => d.folderId === folderId);
}

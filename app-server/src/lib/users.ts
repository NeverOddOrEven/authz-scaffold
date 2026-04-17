// Seeded users for the dev credentials provider. Each `id` matches a
// `user:<id>` subject referenced in spicedb/bootstrap.yaml — so picking
// "alice" here and asking SpiceDB about `user:alice` reach the same actor.
//
// In production these users would come from Entra and be mapped by the
// email local-part (see src/auth.ts `jwt` callback).

export interface SeededUser {
  id: string;
  name: string;
  email: string;
  blurb: string;
}

export const SEEDED_USERS: SeededUser[] = [
  {
    id: "alice",
    name: "Alice Admin",
    email: "alice@acme.example",
    blurb: "org admin — can do everything",
  },
  {
    id: "bob",
    name: "Bob Builder",
    email: "bob@acme.example",
    blurb: "member; edits engineering folder via group eng-team",
  },
  {
    id: "carol",
    name: "Carol Contributor",
    email: "carol@acme.example",
    blurb: "views engineering, edits only document:launch-plan",
  },
  {
    id: "dave",
    name: "Dave Default",
    email: "dave@acme.example",
    blurb: "member; only sees public-docs",
  },
  {
    id: "eve",
    name: "Eve External",
    email: "eve@external.example",
    blurb: "not in the org — everything denies",
  },
];

export function findSeededUser(id: string): SeededUser | undefined {
  return SEEDED_USERS.find((u) => u.id === id);
}

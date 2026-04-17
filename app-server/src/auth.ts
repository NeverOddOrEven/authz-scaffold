// Auth.js v5 configuration.
//
// Two providers are wired up:
//
//   1. Microsoft Entra ID — the "real" OIDC provider. If the AUTH_* env vars
//      are blank (the default in dev), we still register the provider but it
//      simply won't appear as a functional sign-in option.
//
//   2. Credentials ("dev") — a bypass that lets you pick one of the seeded
//      users from `lib/users.ts`. This is guarded by `APP_ENV !== "production"`
//      so the dev picker cannot accidentally ship.
//
// Both providers ultimately put a `spicedbUserId` claim on the session —
// that's the `user:<id>` subject the middleware hands to authz-server.

import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { findSeededUser } from "./lib/users";

const IS_DEV = (process.env.APP_ENV ?? "development") !== "production";

const entraConfigured =
  !!process.env.AUTH_MICROSOFT_ENTRA_ID_ID &&
  !!process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET;

export const authConfig: NextAuthConfig = {
  providers: [
    ...(entraConfigured
      ? [
          MicrosoftEntraID({
            clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
            clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
            issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
          }),
        ]
      : []),
    ...(IS_DEV
      ? [
          Credentials({
            id: "dev",
            name: "Dev pick-a-user",
            credentials: {
              userId: { label: "User", type: "text" },
            },
            authorize: async (creds) => {
              const userId = typeof creds?.userId === "string" ? creds.userId : "";
              const user = findSeededUser(userId);
              if (!user) return null;
              return {
                id: user.id,
                name: user.name,
                email: user.email,
              };
            },
          }),
        ]
      : []),
  ],
  pages: {
    signIn: "/signin",
  },
  session: { strategy: "jwt" },
  callbacks: {
    // Put the SpiceDB subject id on the JWT. For dev users it's `user.id`
    // directly. For Entra, derive from email local-part.
    async jwt({ token, user, profile }) {
      if (user?.id) {
        token.spicedbUserId = user.id;
      }
      if (!token.spicedbUserId && profile?.email) {
        token.spicedbUserId = String(profile.email).split("@")[0];
      }
      return token;
    },
    async session({ session, token }) {
      if (token.spicedbUserId && session.user) {
        (session.user as typeof session.user & { spicedbUserId?: string }).spicedbUserId =
          String(token.spicedbUserId);
      }
      return session;
    },
  },
};

export const { handlers, signIn, signOut, auth } = NextAuth(authConfig);

// Augment the session user type so callers get IntelliSense for spicedbUserId.
declare module "next-auth" {
  interface User {
    id?: string;
  }
  interface Session {
    user: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
      spicedbUserId?: string;
    };
  }
}

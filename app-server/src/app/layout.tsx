import type { Metadata } from "next";
import Link from "next/link";
import { auth, signOut } from "@/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "authz-poc",
  description: "SpiceDB pedagogical demo",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const sid = session?.user?.spicedbUserId;

  return (
    <html lang="en">
      <body>
        <header className="site">
          <nav>
            <Link href="/">home</Link>
            <Link href="/dashboard">dashboard</Link>
            <Link href="/folders/engineering">engineering</Link>
            <Link href="/folders/public-docs">public-docs</Link>
            <Link href="/admin">admin</Link>
            <Link href="/debug/whoami">whoami</Link>
          </nav>
          <div className="user">
            {sid ? (
              <>
                signed in as <strong>{sid}</strong>{" "}
                <form
                  action={async () => {
                    "use server";
                    await signOut({ redirectTo: "/" });
                  }}
                  style={{ display: "inline" }}
                >
                  <button className="ghost" style={{ padding: "0.2rem 0.6rem", fontSize: "0.85rem" }}>
                    sign out
                  </button>
                </form>
              </>
            ) : (
              <Link href="/signin">sign in</Link>
            )}
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

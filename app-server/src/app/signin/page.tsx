import { redirect } from "next/navigation";
import { SEEDED_USERS } from "@/lib/users";
import { signIn, auth } from "@/auth";

const IS_DEV = (process.env.APP_ENV ?? "development") !== "production";
const entraConfigured = !!process.env.AUTH_MICROSOFT_ENTRA_ID_ID;

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const session = await auth();
  if (session?.user?.spicedbUserId) {
    redirect(next ?? "/dashboard");
  }

  return (
    <>
      <h1>Sign in</h1>
      <p className="lede">
        Choose how to authenticate. This is a throwaway demo environment — the
        dev picker below is only enabled when <code>APP_ENV</code> is not{" "}
        <code>production</code>.
      </p>

      {entraConfigured && (
        <>
          <h2>Microsoft Entra</h2>
          <form
            action={async () => {
              "use server";
              await signIn("microsoft-entra-id", {
                redirectTo: next ?? "/dashboard",
              });
            }}
          >
            <button>Sign in with Microsoft Entra</button>
          </form>
        </>
      )}

      {IS_DEV && (
        <>
          <h2>Dev — pick a seeded user</h2>
          <p className="lede">
            Each user's SpiceDB subject id is shown. The middleware uses this
            id to ask <code>authz-server</code> about every request.
          </p>
          <form className="user-picker">
            {SEEDED_USERS.map((u) => (
              <button
                key={u.id}
                formAction={async () => {
                  "use server";
                  await signIn("dev", {
                    userId: u.id,
                    redirectTo: next ?? "/dashboard",
                  });
                }}
              >
                <div className="label">
                  {u.name}{" "}
                  <span className="pill accent mono">user:{u.id}</span>
                </div>
                <div className="blurb">{u.blurb}</div>
              </button>
            ))}
          </form>
        </>
      )}

      {!IS_DEV && !entraConfigured && (
        <div className="card">
          <strong>No sign-in method available.</strong>
          <p>
            Set <code>AUTH_MICROSOFT_ENTRA_ID_ID</code> /{" "}
            <code>AUTH_MICROSOFT_ENTRA_ID_SECRET</code> /{" "}
            <code>AUTH_MICROSOFT_ENTRA_ID_ISSUER</code>, or run with{" "}
            <code>APP_ENV=development</code> to enable the dev picker.
          </p>
        </div>
      )}
    </>
  );
}

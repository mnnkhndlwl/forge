import { redirect } from "next/navigation";
import { auth, signIn } from "@/lib/auth";

const githubEnabled = Boolean(
  process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET
);
const devEnabled = process.env.NODE_ENV !== "production";

export default async function SignInPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <p className="font-mono text-xs uppercase tracking-widest text-forge-accent">
        FORGE
      </p>
      <h1 className="mt-3 text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-forge-muted">
        You&apos;re being hired into a simulated AI company. Authenticate to
        report for duty.
      </p>

      <div className="mt-8 flex flex-col gap-3">
        {githubEnabled && (
          <form
            action={async () => {
              "use server";
              await signIn("github", { redirectTo: "/dashboard" });
            }}
          >
            <button
              type="submit"
              className="w-full rounded-md border border-forge-border bg-forge-panel px-4 py-2 text-sm font-medium hover:border-forge-accent"
            >
              Continue with GitHub
            </button>
          </form>
        )}

        {devEnabled && (
          <form
            action={async (formData: FormData) => {
              "use server";
              const name = String(formData.get("name") ?? "Dev Builder");
              await signIn("dev", { name, redirectTo: "/dashboard" });
            }}
            className="flex flex-col gap-2"
          >
            {githubEnabled && (
              <div className="my-1 text-center text-xs text-forge-muted">
                — or, in dev —
              </div>
            )}
            <input
              name="name"
              defaultValue="Dev Builder"
              className="rounded-md border border-forge-border bg-forge-bg px-3 py-2 text-sm outline-none focus:border-forge-accent"
              placeholder="Your name"
            />
            <button
              type="submit"
              className="w-full rounded-md border border-forge-border bg-forge-panel px-4 py-2 text-sm font-medium hover:border-forge-accent"
            >
              Dev sign in
            </button>
          </form>
        )}

        {!githubEnabled && !devEnabled && (
          <p className="text-sm text-forge-fail">
            No auth providers configured. Set AUTH_GITHUB_ID/SECRET.
          </p>
        )}
      </div>
    </main>
  );
}

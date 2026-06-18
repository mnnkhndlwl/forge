import { signOut } from "@/lib/auth";

export function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/signin" });
      }}
    >
      <button
        type="submit"
        className="rounded-md border border-forge-border px-3 py-1.5 text-xs hover:border-forge-accent"
      >
        Sign out
      </button>
    </form>
  );
}

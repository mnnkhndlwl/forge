import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { db, schema } from "@/lib/db/client";
import { eq } from "drizzle-orm";

// ---------------------------------------------------------------------------
// Auth.js (NextAuth v5).
//
// DECISION: v0 uses a JWT session (no adapter tables) and we mirror the signed-in
// user into our own `users` table on sign-in via the jwt callback. This keeps the
// data model exactly as specified (our `users` row owns xp/progress) without
// pulling in the full adapter schema. GitHub is the only real provider.
//
// DECISION: a dev-only Credentials provider ("dev login") is added when
// NODE_ENV !== production so the eval slice is demoable without a registered
// GitHub OAuth app. It is compiled out of prod by the same guard.
// ---------------------------------------------------------------------------

const isProd = process.env.NODE_ENV === "production";

const providers: NextAuthConfig["providers"] = [];

if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) {
  providers.push(
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    })
  );
}

if (!isProd) {
  providers.push(
    Credentials({
      id: "dev",
      name: "Dev Login",
      credentials: { name: { label: "Name", type: "text" } },
      authorize: async (creds) => {
        const name =
          typeof creds?.name === "string" && creds.name.trim()
            ? creds.name.trim()
            : "Dev Builder";
        // stable id per dev name so progress persists across logins
        const id = `dev:${name.toLowerCase().replace(/\s+/g, "-")}`;
        return {
          id,
          name,
          email: `${id}@forge.local`,
          image: null,
        };
      },
    })
  );
}

export const authConfig: NextAuthConfig = {
  providers,
  session: { strategy: "jwt" },
  pages: { signIn: "/signin" },
  callbacks: {
    async jwt({ token, account, profile, user }) {
      // On sign-in, persist/refresh our own users row and stash our id on the token.
      if (account || user) {
        const githubId =
          account?.provider === "github" && profile?.id != null
            ? String(profile.id)
            : null;
        const id =
          (user?.id as string | undefined) ??
          (githubId ? `gh:${githubId}` : (token.sub as string));
        const name =
          (user?.name as string | undefined) ??
          (profile?.name as string | undefined) ??
          (profile?.login as string | undefined) ??
          "Builder";
        const avatarUrl =
          (user?.image as string | undefined) ??
          (profile?.avatar_url as string | undefined) ??
          null;
        const email =
          (user?.email as string | undefined) ??
          (profile?.email as string | undefined) ??
          null;

        await db
          .insert(schema.users)
          .values({ id, githubId, name, avatarUrl, email })
          .onConflictDoUpdate({
            target: schema.users.id,
            set: { name, avatarUrl, email },
          });

        token.forgeUserId = id;
        token.name = name;
        token.picture = avatarUrl;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.forgeUserId) {
        session.user.id = token.forgeUserId as string;
      }
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

/** Server helper: the current FORGE user id, or null. */
export async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Look up the full users row for the signed-in user. */
export async function currentUser() {
  const id = await currentUserId();
  if (!id) return null;
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, id))
    .limit(1);
  return rows[0] ?? null;
}

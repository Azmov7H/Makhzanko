import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

// The Rust API owns identities. NextAuth only carries its token to the browser.
const API_URL = process.env.API_URL ?? "http://localhost:8080";

type ApiUser = {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  tenantId: string;
  canDeferred: boolean;
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        if (!email || !password) return null;

        const response = await fetch(`${API_URL}/api/v1/auth/login`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password }),
          cache: "no-store",
        });
        if (!response.ok) return null;

        const data = (await response.json()) as { token?: string; user?: ApiUser };
        if (!data.token || !data.user) return null;

        return {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name ?? null,
          role: data.user.role,
          tenantId: data.user.tenantId,
          canDeferred: data.user.canDeferred,
          accessToken: data.token,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        Object.assign(token, {
          userId: user.id,
          accessToken: user.accessToken,
          role: user.role,
          tenantId: user.tenantId,
          canDeferred: user.canDeferred,
        });
      }
      return token;
    },
    session({ session, token }) {
      const claims = token as {
        userId?: string;
        accessToken?: string;
        role?: string;
        tenantId?: string;
        canDeferred?: boolean;
      };
      session.accessToken = claims.accessToken;
      session.user.id = claims.userId ?? "";
      session.user.role = claims.role;
      session.user.tenantId = claims.tenantId;
      session.user.canDeferred = claims.canDeferred;
      return session;
    },
  },
});

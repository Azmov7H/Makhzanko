import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role?: string;
    tenantId?: string;
    canDeferred?: boolean;
    accessToken?: string;
  }

  interface Session {
    accessToken?: string;
    user: {
      id?: string;
      role?: string;
      tenantId?: string;
      canDeferred?: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    accessToken?: string;
    role?: string;
    tenantId?: string;
    canDeferred?: boolean;
  }
}

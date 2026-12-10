import "next-auth";
import "next-auth/jwt";

/** Backend roles (`User.role`). Self-registration allows bookkeeper | business. */
export type Role = "bookkeeper" | "business" | "admin";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image: string;
      role: Role;
    };
    accessToken: string;
    error?: "RefreshAccessTokenError";
  }

  interface User {
    id: string;
    name: string;
    email: string;
    image: string;
    role: Role;
    token: string;
    /** Backend refresh token; kept server-side in the encrypted JWT only. */
    refreshToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    name: string;
    email: string;
    image: string;
    role: Role;
    accessToken: string;
    accessTokenExpires: number;
    /** Never copied into the client-readable session. */
    refreshToken?: string;
    error?: "RefreshAccessTokenError";
  }
}

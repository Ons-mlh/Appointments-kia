import NextAuth from "next-auth";
import KeycloakProvider from "next-auth/providers/keycloak";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    roles?: string[];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    idToken?: string;
    roles?: string[];
  }
}

function getRolesFromIdToken(idToken?: string) {
  if (!idToken) return [];

  try {
    const payload = idToken.split(".")[1];
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
    const realmRoles = decoded.realm_access?.roles || [];
    const clientRoles = decoded.resource_access?.["kia-admin"]?.roles || [];
    const allRoles = [...realmRoles, ...clientRoles];

    return allRoles.filter((role) =>
      ["admin", "agent", "manager"].includes(role),
    );
  } catch {
    return [];
  }
}

const handler = NextAuth({
  providers: [
    KeycloakProvider({
      clientId: process.env.KEYCLOAK_CLIENT_ID!,
      clientSecret: process.env.KEYCLOAK_CLIENT_SECRET!,
      issuer: process.env.KEYCLOAK_ISSUER!,
    }),
  ],

  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.idToken = account.id_token as string;
        token.roles = getRolesFromIdToken(token.idToken);
      }

      return token;
    },

    async session({ session, token }) {
      session.accessToken = token.accessToken;
      session.roles = token.roles || [];

      return session;
    },
  },

  pages: {
    signIn: "/signin",
  },

  secret: process.env.NEXTAUTH_SECRET,
});

export { handler as GET, handler as POST };

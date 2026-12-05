import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email e senha",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" }
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase().trim();
        const password = credentials?.password;
        if (!email || !password) return null;
        const limited = rateLimit({ key: `auth-login:${email}`, limit: 10, windowMs: 15 * 60_000 });
        if (!limited.ok) return null;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;
        const requireEmailVerification =
          process.env.REQUIRE_EMAIL_VERIFICATION === "true" ||
          (process.env.APP_ENV === "production" && process.env.REQUIRE_EMAIL_VERIFICATION !== "false");
        if (requireEmailVerification && !user.emailVerifiedAt) return null;
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;
        return { id: user.id, name: user.name, email: user.email };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      if (token.sub) {
        const membership = await prisma.membership.findFirst({
          where: { userId: token.sub, active: true },
          orderBy: [{ role: "asc" }, { createdAt: "asc" }],
          include: { company: true }
        });
        token.companyId = membership?.companyId;
        token.role = membership?.role;
        token.companyName = membership?.company.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.companyId = token.companyId as string | undefined;
        session.user.role = token.role as string | undefined;
        session.user.companyName = token.companyName as string | undefined;
      }
      return session;
    }
  }
};

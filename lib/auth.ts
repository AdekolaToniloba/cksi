// lib/auth.ts
import { NextAuthOptions, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIPFromHeaders } from "@/lib/utils/ip";
import { logger } from "@/lib/monitoring/logger";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        try {
          const { email, password } = loginSchema.parse(credentials);
          const accountKey = email.trim().toLowerCase();

          // Throttle by client IP and by account so neither password spraying
          // nor a targeted guess against one admin can run unbounded.
          const ip = getClientIPFromHeaders(req?.headers);
          const [byIp, byAccount] = await Promise.all([
            checkRateLimit(RATE_LIMITS.loginByIp, ip),
            checkRateLimit(RATE_LIMITS.loginByAccount, accountKey),
          ]);
          if (!byIp.success || !byAccount.success) {
            logger.warn("Login throttled", { byIp: !byIp.success, byAccount: !byAccount.success });
            return null;
          }

          const user = await prisma.user.findUnique({
            where: { email },
            select: {
              id: true,
              email: true,
              name: true,
              password: true,
              role: true,
            },
          });

          if (!user || !user.password) {
            return null;
          }

          const isValidPassword = await bcrypt.compare(password, user.password);

          if (!isValidPassword) {
            return null;
          }

          // Only allow admin users
          if (user.role !== "ADMIN") {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          };
        } catch (error) {
          logger.error("Login failed with an unexpected error", {
            error: error instanceof Error ? error.name : "Unknown error",
          });
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
};

// Helper function to get current session
export async function getSession() {
  return await getServerSession(authOptions);
}

// Helper function to check if user is admin
export async function isAdmin() {
  const session = await getSession();
  return session?.user?.role === "ADMIN";
}

// Helper function to require admin
export async function requireAdmin() {
  const admin = await isAdmin();
  if (!admin) {
    throw new Error("Unauthorized: Admin access required");
  }
  return true;
}

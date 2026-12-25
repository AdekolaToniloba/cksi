// lib/auth-helpers.ts
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

export type CurrentAdmin = {
  id: string;
  email: string;
  name: string | null;
};

export type AdminCheck =
  | { status: "admin"; admin: CurrentAdmin }
  | { status: "anonymous" }
  | { status: "forbidden" };

/**
 * Resolves the signed-in user's CURRENT authority from the database.
 * The JWT role is only a hint: a demoted or deleted admin keeps a valid
 * token until it expires, so every sensitive check re-reads the user row.
 * Route handlers use requireAdminAuthAPI(); server actions use requireAdminForAction()
 * from lib/admin/actions.ts. Both rely on this check.
 */
export async function checkAdmin(): Promise<AdminCheck> {
  const session = await getSession();
  const userId = session?.user?.id;

  if (!session || !userId) {
    return { status: "anonymous" };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!user || user.role !== "ADMIN") {
    return { status: "forbidden" };
  }

  return {
    status: "admin",
    admin: { id: user.id, email: user.email, name: user.name },
  };
}

/** Returns the current admin, or null when the caller is not an active admin. */
export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  const result = await checkAdmin();
  return result.status === "admin" ? result.admin : null;
}

export async function requireAuth() {
  const session = await getSession();

  if (!session) {
    redirect("/admin/login");
  }

  return session;
}

/** Page/server-component guard. Redirects to the login page when not an active admin. */
export async function requireAdminAuth() {
  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}

/**
 * API-route-safe admin auth guard.
 * Returns 401 for anonymous callers, 403 for signed-in users without
 * current admin authority, and null when the caller is an active admin.
 *
 * Call it before any try/catch that would turn errors into 500s:
 *   const authError = await requireAdminAuthAPI();
 *   if (authError) return authError;
 */
export async function requireAdminAuthAPI(): Promise<NextResponse | null> {
  const result = await checkAdmin();

  if (result.status === "anonymous") {
    return NextResponse.json(
      { success: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  if (result.status === "forbidden") {
    return NextResponse.json(
      { success: false, error: "Admin access required." },
      { status: 403 }
    );
  }

  return null;
}

export async function getAuthUser() {
  const session = await getSession();
  return session?.user || null;
}

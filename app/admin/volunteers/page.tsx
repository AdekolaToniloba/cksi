// app/admin/volunteers/page.tsx
//
// Volunteers: application list, capacity, status changes, search and
// pagination. The page checks the admin role on the server; the list itself
// uses the existing admin-only /api/volunteer endpoints.
import { VolunteerStatus } from "@prisma/client";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { VolunteersManager } from "@/components/admin/volunteers/volunteers-manager";

export const dynamic = "force-dynamic";

export default async function AdminVolunteersPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  await requireAdminAuth();
  const raw = (await searchParams).status;
  const status = Array.isArray(raw) ? raw[0] : raw;
  const initialStatus = status && (Object.values(VolunteerStatus) as string[]).includes(status) ? status : "all";
  return <VolunteersManager initialStatus={initialStatus} />;
}

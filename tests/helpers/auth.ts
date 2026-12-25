import type { Session } from "next-auth";
import { vi } from "vitest";

import { getSession } from "@/lib/auth";

const FIXTURE_EXPIRY = "2099-01-01T00:00:00.000Z";

export const anonymousSession = null;

export const userSession = {
  user: {
    id: "user-test-id",
    name: "Regular User",
    email: "user@example.test",
    role: "USER",
  },
  expires: FIXTURE_EXPIRY,
} satisfies Session;

export const adminSession = {
  user: {
    id: "admin-test-id",
    name: "Admin User",
    email: "admin@example.test",
    role: "ADMIN",
  },
  expires: FIXTURE_EXPIRY,
} satisfies Session;

function getSessionMock() {
  if (!vi.isMockFunction(getSession)) {
    throw new Error(
      'Session test helpers require vi.mock("@/lib/auth", () => ({ getSession: vi.fn() })) in the test file.'
    );
  }

  return vi.mocked(getSession);
}

export function mockSession(session: Session | null) {
  const mockedGetSession = getSessionMock();
  mockedGetSession.mockResolvedValue(session);
  return mockedGetSession;
}

export function resetSessionMock() {
  getSessionMock().mockReset();
}

type CurrentRoleRow = {
  id: string;
  email: string;
  name: string | null;
  role: "ADMIN" | "USER";
};

// Method syntax keeps this compatible with Prisma's fully typed user mocks.
type UserLookupMock = {
  mockResolvedValue(value: CurrentRoleRow | null): unknown;
};

/**
 * Admin guards re-read the user's current role from the database, so tests must
 * say what that row contains. Pass null for a deleted account.
 */
export function mockCurrentRole(
  findUnique: UserLookupMock,
  role: "ADMIN" | "USER" | null,
  session: Session | null = adminSession
) {
  findUnique.mockResolvedValue(
    role && session
      ? {
          id: session.user.id,
          email: session.user.email ?? "",
          name: session.user.name ?? null,
          role,
        }
      : null
  );
}

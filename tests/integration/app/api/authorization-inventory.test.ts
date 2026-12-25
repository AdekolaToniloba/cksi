import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Every data access other than the guard's own user lookup goes through this spy,
// so a test can prove a rejected request never reached the handler's logic.
const dataAccess = vi.hoisted(() => vi.fn());
const userFindUnique = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth", () => ({
  getSession: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const trackedModel = new Proxy(
    {},
    {
      get: () => (...args: unknown[]) => {
        dataAccess(...args);
        return Promise.resolve(null);
      },
    }
  );
  const client: Record<string | symbol, unknown> = {
    user: { findUnique: userFindUnique },
  };
  return {
    prisma: new Proxy(client, {
      get: (target, key) => (key in target ? target[key] : trackedModel),
    }),
  };
});

vi.mock("@/lib/db/homepage", () => ({
  HomepageService: new Proxy(
    {},
    {
      get: () => (...args: unknown[]) => {
        dataAccess(...args);
        return Promise.resolve(null);
      },
    }
  ),
}));

vi.mock("@/lib/monitoring/health", () => ({
  getHealthStatus: vi.fn(async (...args: unknown[]) => {
    dataAccess(...args);
    return { status: "healthy", timestamp: "2026-01-01T00:00:00.000Z" };
  }),
}));

vi.mock("cloudinary", () => ({
  v2: {
    config: vi.fn(),
    uploader: {
      upload_stream: vi.fn((...args: unknown[]) => {
        dataAccess(...args);
        return { end: vi.fn() };
      }),
      destroy: vi.fn(async (...args: unknown[]) => {
        dataAccess(...args);
        return { result: "ok" };
      }),
    },
  },
}));

import {
  adminSession,
  anonymousSession,
  mockCurrentRole,
  mockSession,
  userSession,
} from "@/tests/helpers/auth";
import { createRouteContext, createRouteRequest } from "@/tests/helpers/routes";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Handler = (request: NextRequest, context: unknown) => Promise<Response>;

/**
 * Every exported API method must appear here as "admin" or "public".
 * A new route or method fails the inventory test until it is classified,
 * and every "admin" entry is exercised against anonymous, non-admin and
 * demoted-admin callers below.
 */
const ACCESS_POLICY: Record<string, "admin" | "public"> = {
  "admin/gallery/events/[id]/media/[mediaId] PATCH": "admin",
  "admin/gallery/events/[id]/media/[mediaId] DELETE": "admin",
  "admin/gallery/events/[id]/media GET": "admin",
  "admin/gallery/events/[id]/media POST": "admin",
  "admin/gallery/events/[id] GET": "admin",
  "admin/gallery/events/[id] PATCH": "admin",
  "admin/gallery/events/[id] DELETE": "admin",
  "admin/gallery/events GET": "admin",
  "admin/gallery/events POST": "admin",
  "admin/donations/transfers GET": "admin",
  "admin/donations/transfers/confirm POST": "admin",
  "admin/donations/transfers/[id]/reject POST": "admin",
  "admin/health GET": "admin",
  "admin/jobs/reconcile-payments GET": "admin",
  "admin/jobs/reconcile-payments POST": "admin",
  "admin/jobs/send-receipts GET": "admin",
  "admin/jobs/send-receipts POST": "admin",
  "admin/metrics GET": "admin",
  "admin/stats/blog GET": "admin",
  "admin/stats/donations GET": "admin",
  "admin/stats/gallery GET": "admin",
  "admin/stats/programs GET": "admin",
  "auth/[...nextauth] GET": "public",
  "auth/[...nextauth] POST": "public",
  "contact POST": "public",
  "donations/checkout POST": "public",
  "donations/create POST": "public",
  "donations/export GET": "admin",
  "donations/list GET": "admin",
  "donations/status POST": "public",
  "donations/transfer-notification POST": "public",
  "donations/verify POST": "public",
  "gallery/events/[slug] GET": "public",
  "gallery/events GET": "public",
  "hero/[id] PUT": "admin",
  "hero/[id] DELETE": "admin",
  "hero GET": "public",
  "hero POST": "admin",
  "homepage/[id] PUT": "admin",
  "homepage GET": "public",
  "homepage POST": "admin",
  "newsletter POST": "public",
  "storage/cloudinary/upload POST": "admin",
  "storage/cloudinary/upload DELETE": "admin",
  "volunteer/[id] GET": "admin",
  "volunteer/[id] PATCH": "admin",
  "volunteer/[id] DELETE": "admin",
  "volunteer/metrics GET": "admin",
  "volunteer GET": "admin",
  "volunteer POST": "public",
  "webhooks/bachs POST": "public",
  "webhooks/paystack POST": "public",
};

const ROUTE_MODULES: Record<string, () => Promise<object>> = {
  "admin/gallery/events/[id]/media/[mediaId]": () =>
    import("@/app/api/admin/gallery/events/[id]/media/[mediaId]/route"),
  "admin/gallery/events/[id]/media": () =>
    import("@/app/api/admin/gallery/events/[id]/media/route"),
  "admin/gallery/events/[id]": () =>
    import("@/app/api/admin/gallery/events/[id]/route"),
  "admin/gallery/events": () =>
    import("@/app/api/admin/gallery/events/route"),
  "admin/donations/transfers": () => import("@/app/api/admin/donations/transfers/route"),
  "admin/donations/transfers/confirm": () =>
    import("@/app/api/admin/donations/transfers/confirm/route"),
  "admin/donations/transfers/[id]/reject": () =>
    import("@/app/api/admin/donations/transfers/[id]/reject/route"),
  "admin/jobs/reconcile-payments": () => import("@/app/api/admin/jobs/reconcile-payments/route"),
  "admin/jobs/send-receipts": () => import("@/app/api/admin/jobs/send-receipts/route"),
  "admin/health": () => import("@/app/api/admin/health/route"),
  "admin/metrics": () => import("@/app/api/admin/metrics/route"),
  "admin/stats/blog": () => import("@/app/api/admin/stats/blog/route"),
  "admin/stats/donations": () =>
    import("@/app/api/admin/stats/donations/route"),
  "admin/stats/gallery": () =>
    import("@/app/api/admin/stats/gallery/route"),
  "admin/stats/programs": () =>
    import("@/app/api/admin/stats/programs/route"),
  "donations/export": () => import("@/app/api/donations/export/route"),
  "donations/list": () => import("@/app/api/donations/list/route"),
  "hero/[id]": () => import("@/app/api/hero/[id]/route"),
  hero: () => import("@/app/api/hero/route"),
  "homepage/[id]": () => import("@/app/api/homepage/[id]/route"),
  homepage: () => import("@/app/api/homepage/route"),
  "storage/cloudinary/upload": () =>
    import("@/app/api/storage/cloudinary/upload/route"),
  "volunteer/[id]": () => import("@/app/api/volunteer/[id]/route"),
  "volunteer/metrics": () => import("@/app/api/volunteer/metrics/route"),
  volunteer: () => import("@/app/api/volunteer/route"),
};

const API_ROOT = path.join(process.cwd(), "app/api");
const METHODS: Method[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

function discoverRouteMethods(): string[] {
  const found: string[] = [];

  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (entry.name !== "route.ts") continue;

      const routePath = path.relative(API_ROOT, dir).split(path.sep).join("/");
      const source = readFileSync(fullPath, "utf8");
      for (const method of METHODS) {
        const declared =
          new RegExp(`export\\s+async\\s+function\\s+${method}\\b`).test(source) ||
          new RegExp(`export\\s*\\{[^}]*\\bas\\s+${method}\\b`).test(source);
        if (declared) found.push(`${routePath} ${method}`);
      }
    }
  };

  walk(API_ROOT);
  return found.sort();
}

const adminEntries = Object.entries(ACCESS_POLICY)
  .filter(([, access]) => access === "admin")
  .map(([key]) => {
    const [route, method] = key.split(" ") as [string, Method];
    return { route, method };
  });

async function callRoute(route: string, method: Method) {
  const loadModule = ROUTE_MODULES[route];
  if (!loadModule) throw new Error(`No module loader registered for ${route}`);

  const routeModule: Record<string, unknown> = { ...(await loadModule()) };
  const exported = routeModule[method];
  if (typeof exported !== "function") throw new Error(`${route} does not export ${method}`);
  const handler = exported as Handler;

  const hasBody = method === "POST" || method === "PUT" || method === "PATCH";
  const request = createRouteRequest(`/api/${route}`, {
    method,
    json: hasBody ? { probe: true } : undefined,
  });

  return handler(request, createRouteContext({ id: "id_1", mediaId: "media_1", slug: "slug_1" }));
}

describe("API authorization inventory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("classifies every exported API method", () => {
    expect(discoverRouteMethods()).toEqual(Object.keys(ACCESS_POLICY).sort());
  });

  describe.each(adminEntries)("$method /api/$route", ({ route, method }) => {
    it("returns 401 for anonymous callers without touching data", async () => {
      mockSession(anonymousSession);

      const response = await callRoute(route, method);

      expect(response.status).toBe(401);
      expect(dataAccess).not.toHaveBeenCalled();
    });

    it("returns 403 for signed-in non-admins without touching data", async () => {
      mockSession(userSession);
      mockCurrentRole(userFindUnique, "USER", userSession);

      const response = await callRoute(route, method);

      expect(response.status).toBe(403);
      expect(dataAccess).not.toHaveBeenCalled();
    });

    it("returns 403 when the admin role was revoked after sign-in", async () => {
      mockSession(adminSession);
      mockCurrentRole(userFindUnique, "USER");

      const response = await callRoute(route, method);

      expect(response.status).toBe(403);
      expect(dataAccess).not.toHaveBeenCalled();
    });

    it("returns 403 when the admin account no longer exists", async () => {
      mockSession(adminSession);
      mockCurrentRole(userFindUnique, null);

      const response = await callRoute(route, method);

      expect(response.status).toBe(403);
      expect(dataAccess).not.toHaveBeenCalled();
    });
  });
});

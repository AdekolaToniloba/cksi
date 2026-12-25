import { beforeEach, describe, expect, it, vi } from "vitest";

const txMock = vi.hoisted(() => ({
  $executeRaw: vi.fn(),
  volunteer: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  notificationDelivery: {
    createMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (callback: (tx: typeof txMock) => unknown) =>
      callback(txMock)
    ),
    volunteer: {
      findFirst: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: vi.fn(async () => ({
    success: true,
    remaining: 1,
    retryAfterSeconds: 0,
  })),
}));

vi.mock("@/lib/utils/ip", () => ({
  getClientIP: vi.fn(() => "127.0.0.1"),
}));

vi.mock("@/lib/monitoring/volunteer-logger", () => ({
  logVolunteerActivity: vi.fn(),
}));

import { POST } from "@/app/api/volunteer/route";
import { prisma } from "@/lib/prisma";
import { logVolunteerActivity } from "@/lib/monitoring/volunteer-logger";
import { expectValidationFailure } from "@/tests/helpers/assertions";
import { createRouteRequest } from "@/tests/helpers/routes";

describe("POST /api/volunteer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a validation failure for invalid JSON input", async () => {
    const response = await POST(
      createRouteRequest("/api/volunteer", {
        method: "POST",
        json: {},
      })
    );

    const body = await expectValidationFailure(response);

    expect(body.success).toBe(false);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(txMock.volunteer.create).not.toHaveBeenCalled();
    expect(logVolunteerActivity).toHaveBeenCalledWith(
      "volunteer_validation_error",
      expect.objectContaining({
        duration: expect.any(Number),
        errors: expect.any(Array),
      }),
      "warn"
    );
  });

  const validApplication = {
    name: "Adaeze Okafor",
    email: "ada@example.test",
    phone: "+234 801 234 5678",
    state: "Lagos",
    country: "Nigeria",
    capacity: "TEACHING",
    additionalHelp: "I can teach reading on weekends.",
    receiveUpdates: false,
  };

  it("takes the per-email lock before checking for duplicates, inside one transaction", async () => {
    txMock.volunteer.findFirst.mockResolvedValue(null);
    txMock.volunteer.create.mockResolvedValue({ id: "vol_1", ...validApplication });

    const response = await POST(
      createRouteRequest("/api/volunteer", { method: "POST", json: validApplication })
    );

    expect(response.status).toBe(201);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    const lockOrder = txMock.$executeRaw.mock.invocationCallOrder[0];
    const checkOrder = txMock.volunteer.findFirst.mock.invocationCallOrder[0];
    const createOrder = txMock.volunteer.create.mock.invocationCallOrder[0];
    expect(lockOrder).toBeLessThan(checkOrder);
    expect(checkOrder).toBeLessThan(createOrder);
    expect(txMock.$executeRaw.mock.calls[0]).toContain("volunteer:ada@example.test");
    // Acknowledgement and staff alert are queued in the same transaction, after the insert.
    expect(txMock.notificationDelivery.createMany).toHaveBeenCalledTimes(1);
    expect(txMock.notificationDelivery.createMany.mock.invocationCallOrder[0]).toBeGreaterThan(createOrder);
    expect(txMock.notificationDelivery.createMany).toHaveBeenCalledWith({
      data: [
        { volunteerId: "vol_1", kind: "VOLUNTEER_ACKNOWLEDGEMENT", eventKey: "volunteer:vol_1:acknowledgement" },
        { volunteerId: "vol_1", kind: "VOLUNTEER_STAFF_ALERT", eventKey: "volunteer:vol_1:staff-alert" },
      ],
    });
  });

  it("returns 409 without inserting when a recent application exists", async () => {
    txMock.volunteer.findFirst.mockResolvedValue({ id: "vol_existing" });

    const response = await POST(
      createRouteRequest("/api/volunteer", { method: "POST", json: validApplication })
    );

    expect(response.status).toBe(409);
    expect(txMock.volunteer.create).not.toHaveBeenCalled();
    expect(txMock.notificationDelivery.createMany).not.toHaveBeenCalled();
  });
});

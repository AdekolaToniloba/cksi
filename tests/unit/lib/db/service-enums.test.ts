import { beforeEach, describe, expect, it, vi } from "vitest";

// These services used Prisma enums imported with `export type`, which are erased
// at runtime: every enum member access threw. These tests exercise each path.
const dbMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  blogPost: { findMany: vi.fn(), count: vi.fn() },
  donation: { count: vi.fn(), aggregate: vi.fn() },
  program: { findMany: vi.fn() },
}));

vi.mock("@/lib/db/index", () => ({ db: dbMock }));

import { AuthService } from "@/lib/db/auth";
import { BlogService } from "@/lib/db/blog";
import { DonationService } from "@/lib/db/donations";
import { ProgramService } from "@/lib/db/programs";

describe("lib/db services use runtime Prisma enums", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("AuthService.isAdmin compares against Role.ADMIN", async () => {
    dbMock.user.findUnique.mockResolvedValue({ role: "ADMIN" });
    await expect(AuthService.isAdmin("user_1")).resolves.toBe(true);

    dbMock.user.findUnique.mockResolvedValue({ role: "USER" });
    await expect(AuthService.isAdmin("user_1")).resolves.toBe(false);
  });

  it("BlogService.getPublishedPosts filters by PostStatus.PUBLISHED", async () => {
    dbMock.blogPost.findMany.mockResolvedValue([]);
    dbMock.blogPost.count.mockResolvedValue(0);

    await BlogService.getPublishedPosts();

    expect(dbMock.blogPost.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "PUBLISHED" }),
      })
    );
  });

  it("DonationService.getDonationStats filters by DonationStatus.COMPLETED", async () => {
    dbMock.donation.count.mockResolvedValue(0);
    dbMock.donation.aggregate.mockResolvedValue({ _sum: { amount: null } });

    await DonationService.getDonationStats();

    for (const [args] of dbMock.donation.count.mock.calls) {
      expect(args.where.status).toBe("COMPLETED");
    }
  });

  it("ProgramService.getActivePrograms filters by ProgramStatus.ACTIVE", async () => {
    dbMock.program.findMany.mockResolvedValue([]);

    await ProgramService.getActivePrograms();

    expect(dbMock.program.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "ACTIVE" }),
      })
    );
  });
});

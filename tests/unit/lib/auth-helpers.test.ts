import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  blogPost: { create: vi.fn(), update: vi.fn(), delete: vi.fn(), findUnique: vi.fn() },
}));

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

import { createBlogPost, deleteBlogPost, updateBlogPost } from "@/actions/blog";
import { getCurrentAdmin, requireAdminAuth } from "@/lib/auth-helpers";
import {
  adminSession,
  anonymousSession,
  mockCurrentRole,
  mockSession,
  userSession,
} from "@/tests/helpers/auth";

describe("current-admin guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null for anonymous callers without a database lookup", async () => {
    mockSession(anonymousSession);

    await expect(getCurrentAdmin()).resolves.toBeNull();
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns the admin from the database, not the token", async () => {
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "ADMIN");

    await expect(getCurrentAdmin()).resolves.toEqual({
      id: adminSession.user.id,
      email: adminSession.user.email,
      name: adminSession.user.name,
    });
  });

  it("treats a demoted admin as not an admin", async () => {
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "USER");

    await expect(getCurrentAdmin()).resolves.toBeNull();
  });

  it("redirects page requests from non-admins to the login page", async () => {
    mockSession(userSession);
    mockCurrentRole(prismaMock.user.findUnique, "USER", userSession);

    await expect(requireAdminAuth()).rejects.toThrow("NEXT_REDIRECT:/admin/login");
  });

  it("lets active admins through the page guard", async () => {
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "ADMIN");

    await expect(requireAdminAuth()).resolves.toMatchObject({ id: adminSession.user.id });
  });
});

describe("blog server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "USER");
  });

  it("refuses to create posts for a non-admin", async () => {
    const result = await createBlogPost({ success: false }, new FormData());

    expect(result).toEqual({ success: false, message: "Unauthorized" });
    expect(prismaMock.blogPost.create).not.toHaveBeenCalled();
  });

  it("refuses to update posts for a non-admin", async () => {
    const result = await updateBlogPost("post_1", { success: false }, new FormData());

    expect(result).toEqual({ success: false, message: "Unauthorized" });
    expect(prismaMock.blogPost.update).not.toHaveBeenCalled();
  });

  it("refuses to delete posts for a non-admin", async () => {
    const result = await deleteBlogPost("post_1");

    expect(result).toEqual({ success: false, error: "Unauthorized" });
    expect(prismaMock.blogPost.delete).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from "vitest";

// Regression: Prisma Client loads the project .env for undefined variables on
// import. The test setup must keep provider credentials blank even after that.
describe("test environment isolation", () => {
  it("keeps provider credentials blank after Prisma Client is imported", async () => {
    await import("@prisma/client");
    for (const name of ["EMAIL_SERVER_HOST", "EMAIL_SERVER_PASSWORD", "BACHS_API_KEY", "PAYSTACK_SECRET_KEY", "GOOGLE_PRIVATE_KEY", "CKSI_NOTIFICATION_RECIPIENTS"]) {
      expect(process.env[name], name).toBe("");
    }
  });

  it("never points DATABASE_URL anywhere but a test database", async () => {
    await import("@prisma/client");
    const url = process.env.DATABASE_URL ?? "";
    expect(url === "" || new URL(url).pathname.toLowerCase().includes("test")).toBe(true);
  });
});

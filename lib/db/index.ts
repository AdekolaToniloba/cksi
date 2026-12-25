// lib/db/index.ts
//
// Services in lib/db share the application's single Prisma client (and so its
// single connection pool) from lib/prisma.ts.
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";

export const db = prisma;

// Database health check
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error("Database health check failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return false;
  }
}

// Database connection info
export async function getDatabaseInfo() {
  try {
    const result = await db.$queryRaw<Array<{ version: string }>>`SELECT VERSION() as version`;
    return result[0]?.version || "Unknown";
  } catch (error) {
    logger.error("Failed to get database info", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return "Error getting version";
  }
}

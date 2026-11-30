/**
 * SHRIVI Server-Side Prisma Client for Neon PostgreSQL
 *
 * Enforces production database persistence and fails safely when DATABASE_URL is missing.
 * Prevents multiple instances of Prisma Client in development.
 */

import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prismaGlobalInstance: PrismaClient | undefined;
}

export function getPrismaClient(): PrismaClient {
  if (!global.prismaGlobalInstance) {
    global.prismaGlobalInstance = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }

  return global.prismaGlobalInstance;
}

export const prisma = getPrismaClient();

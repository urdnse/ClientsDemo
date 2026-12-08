/**
 * SHRIVI Local QA Admin Secure Onboarding Script
 *
 * Strictly restricted to local QA PostgreSQL (127.0.0.1:5432 / shrivi_qa_test / shrivi_qa).
 * Refuses any non-loopback or production database unconditionally.
 * Uses the application's native scrypt hashing and timing-safe verification
 * utilities (src/server/security/passwords.ts) without hardcoding credentials.
 *
 * Usage (Local QA only):
 *   INITIAL_ADMIN_EMAIL="qa-admin@shrivi.test" \
 *   INITIAL_ADMIN_NAME="SHRIVI QA Admin" \
 *   INITIAL_ADMIN_PASSWORD="<strong-password>" \
 *   node --env-file=.env.local prisma/create-admin.ts
 */

import { createRequire } from "module";
import { PrismaClient, Role } from "@prisma/client";
import type * as PasswordUtils from "../src/server/security/passwords";
import { assertSafeDatabaseIdentity } from "./db-safety-guard.mjs";

const require = createRequire(import.meta.url);
const { hashPassword, verifyPassword } = require("../src/server/security/passwords.ts") as typeof PasswordUtils;

const prisma = new PrismaClient();

async function main() {
  const verifiedDb = await assertSafeDatabaseIdentity(prisma, {
    operation: "prisma/create-admin.ts",
    requireLocalQa: true,
    requireQaJwtSecret: true,
  });
  console.log(
    `Verified QA database target: ${verifiedDb.hostname}:${verifiedDb.port}/${verifiedDb.database} (role: ${verifiedDb.role})`
  );
  const email = (process.env.INITIAL_ADMIN_EMAIL || "").trim().toLowerCase();
  const name = (process.env.INITIAL_ADMIN_NAME || "Riddhi Jewellers Admin").trim();
  const phone = process.env.INITIAL_ADMIN_PHONE?.trim() || undefined;
  const password = process.env.INITIAL_ADMIN_PASSWORD || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("INITIAL_ADMIN_EMAIL must be provided and set to a valid email address.");
  }

  if (!name) {
    throw new Error("INITIAL_ADMIN_NAME cannot be empty.");
  }

  if (password.length < 12) {
    throw new Error("INITIAL_ADMIN_PASSWORD must be at least 12 characters long.");
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { role: Role.ADMIN },
    select: { id: true, email: true },
  });

  if (existingAdmin) {
    throw new Error(
      `An administrator account already exists (${existingAdmin.email}). Refusing to create or overwrite automatically.`
    );
  }

  const existingUserWithEmail = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });

  if (existingUserWithEmail) {
    throw new Error(
      `A non-admin user already exists for ${email} (role: ${existingUserWithEmail.role}). Aborting.`
    );
  }

  const passwordHash = await hashPassword(password);
  const verified = await verifyPassword(password, passwordHash);

  if (!verified) {
    throw new Error("Generated scrypt password hash failed verification check.");
  }

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      role: Role.ADMIN,
      phone,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  console.log("Initial administrator created successfully:", admin);
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Admin creation aborted: ${message}`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

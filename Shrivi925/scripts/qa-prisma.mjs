#!/usr/bin/env node
/**
 * Safe Local QA Prisma & Isolation Runner
 *
 * Explicitly loads ONLY `.env.local` (never root `.env`), validates both
 * `.env.local` URL safety and actual PostgreSQL connection identity
 * (`127.0.0.1:5432` / `shrivi_qa_test` / `shrivi_qa`), blocks destructive reset
 * commands, and forwards safe Prisma commands with isolated env vars.
 *
 * Usage:
 *   node scripts/qa-prisma.mjs --check-only
 *   node scripts/qa-prisma.mjs migrate status
 *   node scripts/qa-prisma.mjs validate
 */

import path from "path";
import { execFileSync } from "child_process";
import { PrismaClient } from "@prisma/client";
import {
  assertSafeDatabaseIdentity,
  parseEnvFile,
} from "../prisma/db-safety-guard.mjs";

const ALLOWED_SUBCOMMANDS = new Set([
  "validate",
  "generate",
  "migrate:status",
  "migrate:deploy",
]);

const FORBIDDEN_FLAGS = new Set([
  "reset",
  "--force-reset",
  "--accept-data-loss",
  "--skip-seed",
]);

function loadQaEnvOnly(rootDir) {
  const qaEnvPath = path.join(rootDir, ".env.local");
  const qaEnv = parseEnvFile(qaEnvPath);
  if (!qaEnv || !qaEnv.DATABASE_URL) {
    throw new Error("DB_GUARD_BLOCKED: .env.local with QA DATABASE_URL is required.");
  }

  for (const [k, v] of Object.entries(qaEnv)) {
    process.env[k] = v;
  }
  return qaEnv;
}

async function main() {
  const args = process.argv.slice(2);
  const rootDir = process.cwd();

  const qaEnv = loadQaEnvOnly(rootDir);

  const prisma = new PrismaClient({
    datasources: { db: { url: qaEnv.DATABASE_URL } },
  });

  let verified;
  try {
    verified = await assertSafeDatabaseIdentity(prisma, {
      operation: "scripts/qa-prisma.mjs",
      requireLocalQa: true,
      requireQaJwtSecret: true,
    });
  } finally {
    await prisma.$disconnect();
  }

  if (args.length === 0 || args[0] === "--check-only") {
    console.log(
      JSON.stringify(
        {
          status: "QA_ISOLATION_VERIFIED",
          hostname: verified.hostname,
          port: verified.port,
          database: verified.database,
          role: verified.role,
          serverIp: verified.serverIp,
          isLocalQa: verified.isLocalQa,
        },
        null,
        2
      )
    );
    return;
  }

  for (const arg of args) {
    if (FORBIDDEN_FLAGS.has(arg)) {
      throw new Error(
        `DB_GUARD_BLOCKED: Destructive Prisma argument '${arg}' is prohibited in QA wrapper.`
      );
    }
  }

  const commandKey =
    args.length >= 2 && args[0] === "migrate"
      ? `migrate:${args[1]}`
      : args[0];

  if (!ALLOWED_SUBCOMMANDS.has(commandKey)) {
    throw new Error(
      `DB_GUARD_BLOCKED: Unsupported Prisma command '${args.join(" ")}'. Allowed: ${Array.from(ALLOWED_SUBCOMMANDS).join(", ")}`
    );
  }

  const safeChildEnv = {
    ...process.env,
    ...qaEnv,
  };

  execFileSync("npx", ["prisma", ...args], {
    stdio: "inherit",
    env: safeChildEnv,
  });
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});

/**
 * SHRIVI Production Database Safety & Local QA Isolation Guard
 *
 * Prevents accidental reads/writes against remote/production PostgreSQL (Neon)
 * by validating BOTH pre-connection URL configuration AND live PostgreSQL
 * connection identity (`current_database()`, `current_user`, `inet_server_addr()`).
 *
 * Never prints secret values, passwords, JWTs, or full connection strings.
 */

import fs from "fs";
import path from "path";

export const REQUIRED_QA_DATABASE = "shrivi_qa_test";
export const REQUIRED_QA_ROLE = "shrivi_qa";
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost"]);
const LOOPBACK_PG_ADDRS = new Set(["127.0.0.1", "127.0.0.1/32", "::1", "::1/128"]);

export function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const parsed = {};
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    parsed[key] = val;
  }
  return parsed;
}

export function parseSafeDatabaseUrl(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) {
    throw new Error(
      "DB_GUARD_BLOCKED: DATABASE_URL is not configured. Load .env.local explicitly (node --env-file=.env.local ...)."
    );
  }

  let u;
  try {
    u = new URL(trimmed);
  } catch {
    throw new Error("DB_GUARD_BLOCKED: DATABASE_URL is not a valid connection URL.");
  }

  if (u.protocol !== "postgres:" && u.protocol !== "postgresql:") {
    throw new Error(`DB_GUARD_BLOCKED: Unsupported DATABASE_URL protocol '${u.protocol}'.`);
  }

  return {
    protocol: u.protocol,
    hostname: u.hostname.toLowerCase(),
    port: u.port ? Number(u.port) : 5432,
    database: decodeURIComponent(u.pathname.replace(/^\//, "")),
    username: decodeURIComponent(u.username || ""),
  };
}

export function assertLocalQaEnvPrecheck(options) {
  const requireLocalQa = options.requireLocalQa ?? true;
  const parsed = parseSafeDatabaseUrl(process.env.DATABASE_URL);
  const rootDir = options.cwd ?? process.cwd();
  const prodEnv = parseEnvFile(path.join(rootDir, ".env"));

  if (requireLocalQa) {
    if (parsed.hostname.includes("neon.tech")) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Remote Neon host '${parsed.hostname}' is prohibited for local QA operations.`
      );
    }
    if (!LOOPBACK_HOSTS.has(parsed.hostname)) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Host '${parsed.hostname}' is not loopback (127.0.0.1 or localhost required).`
      );
    }
    if (parsed.database !== REQUIRED_QA_DATABASE) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Target database '${parsed.database}' rejected; strictly expected '${REQUIRED_QA_DATABASE}'.`
      );
    }
    if (parsed.username !== REQUIRED_QA_ROLE) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Target role '${parsed.username || "<none>"}' rejected; strictly expected '${REQUIRED_QA_ROLE}'.`
      );
    }

    if (prodEnv?.DATABASE_URL) {
      const prodDb = parseSafeDatabaseUrl(prodEnv.DATABASE_URL);
      if (
        parsed.hostname === prodDb.hostname &&
        parsed.database === prodDb.database
      ) {
        throw new Error(
          `DB_GUARD_BLOCKED [${options.operation}]: DATABASE_URL matches production .env target and cannot be used for QA.`
        );
      }
    }

    if (options.requireQaJwtSecret) {
      const qaJwt = (process.env.JWT_SECRET || "").trim();
      if (qaJwt.length < 32) {
        throw new Error(
          `DB_GUARD_BLOCKED [${options.operation}]: QA JWT_SECRET must be at least 32 characters.`
        );
      }
      if (prodEnv?.JWT_SECRET && qaJwt === prodEnv.JWT_SECRET.trim()) {
        throw new Error(
          `DB_GUARD_BLOCKED [${options.operation}]: QA JWT_SECRET matches production .env secret.`
        );
      }
    }

    const rzpServer = (process.env.RAZORPAY_KEY_ID || "").trim();
    const rzpPublic = (process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    if (rzpServer.startsWith("rzp_live_") || rzpPublic.startsWith("rzp_live_")) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Live Razorpay credentials are prohibited in local QA.`
      );
    }
  }

  return parsed;
}

export async function assertSafeDatabaseIdentity(prisma, options) {
  const requireLocalQa = options.requireLocalQa ?? true;
  const urlMeta = assertLocalQaEnvPrecheck({
    operation: options.operation,
    requireLocalQa,
    requireQaJwtSecret: options.requireQaJwtSecret,
    cwd: options.cwd,
  });

  const rows = await prisma.$queryRaw`
    SELECT
      current_database() AS db,
      current_user AS role,
      inet_server_addr()::text AS server_ip,
      inet_server_port() AS server_port
  `;

  const row = rows[0];
  if (!row) {
    throw new Error(
      `DB_GUARD_BLOCKED [${options.operation}]: Failed to read connected PostgreSQL identity.`
    );
  }

  const actualDb = (row.db || "").trim();
  const actualRole = (row.role || "").trim();
  const actualIp = row.server_ip ? row.server_ip.trim() : null;
  const actualPort = typeof row.server_port === "number" ? row.server_port : null;

  if (requireLocalQa) {
    if (actualDb !== REQUIRED_QA_DATABASE) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Actual connected database '${actualDb}' does not match '${REQUIRED_QA_DATABASE}'.`
      );
    }
    if (actualRole !== REQUIRED_QA_ROLE) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Actual connected role '${actualRole}' does not match '${REQUIRED_QA_ROLE}'.`
      );
    }
    if (actualIp !== null && !LOOPBACK_PG_ADDRS.has(actualIp)) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Actual PostgreSQL server IP '${actualIp}' is not loopback.`
      );
    }
    if (actualPort !== null && actualPort !== 5432) {
      throw new Error(
        `DB_GUARD_BLOCKED [${options.operation}]: Actual PostgreSQL server port '${actualPort}' does not match 5432.`
      );
    }
  }

  return {
    hostname: urlMeta.hostname,
    port: urlMeta.port,
    database: actualDb,
    role: actualRole,
    serverIp: actualIp,
    serverPort: actualPort,
    isLocalQa:
      LOOPBACK_HOSTS.has(urlMeta.hostname) &&
      actualDb === REQUIRED_QA_DATABASE &&
      actualRole === REQUIRED_QA_ROLE,
  };
}

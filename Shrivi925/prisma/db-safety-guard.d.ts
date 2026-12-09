import type { PrismaClient } from "@prisma/client";

export declare const REQUIRED_QA_DATABASE = "shrivi_qa_test";
export declare const REQUIRED_QA_ROLE = "shrivi_qa";

export interface ParsedDatabaseUrl {
  protocol: string;
  hostname: string;
  port: number;
  database: string;
  username: string;
}

export interface VerifiedDatabaseIdentity {
  hostname: string;
  port: number;
  database: string;
  role: string;
  serverIp: string | null;
  serverPort: number | null;
  isLocalQa: boolean;
}

export interface DatabaseGuardOptions {
  operation: string;
  requireLocalQa?: boolean;
  requireQaJwtSecret?: boolean;
  cwd?: string;
}

export declare function parseEnvFile(filePath: string): Record<string, string> | null;
export declare function parseSafeDatabaseUrl(rawUrl: string | undefined): ParsedDatabaseUrl;
export declare function assertLocalQaEnvPrecheck(options: DatabaseGuardOptions): ParsedDatabaseUrl;
export declare function assertSafeDatabaseIdentity(
  prisma: PrismaClient,
  options: DatabaseGuardOptions
): Promise<VerifiedDatabaseIdentity>;

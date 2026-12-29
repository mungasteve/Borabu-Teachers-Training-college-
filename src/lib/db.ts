import fs from 'fs';
import path from 'path';
import { Pool, type PoolConfig } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../generated/prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
  var __bttcPgPool: Pool | undefined;
  var __bttcSqliteConfigured: boolean | undefined;
}

export function isPostgresUrl(url?: string): boolean {
  const value = (url ?? '').trim();
  return value.startsWith('postgres://') || value.startsWith('postgresql://');
}

function getConfiguredDatabaseUrl(): string | undefined {
  // Prefer Vercel Supabase/Neon pooled IPv4 URLs at runtime for serverless reliability
  return (
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    undefined
  );
}

function buildPgPoolConfig(rawUrl: string): PoolConfig {
  try {
    const parsed = new URL(rawUrl);
    const isLocalHost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1';
    // Strip sslmode/uselibpqcompat so pg-connection-string v2+ does not enforce verify-full
    // against Supabase pooler intermediate certs on serverless Node runtimes.
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('uselibpqcompat');
    parsed.searchParams.delete('pgbouncer');
    parsed.searchParams.delete('supa');
    return {
      connectionString: parsed.toString(),
      ...(isLocalHost ? {} : { ssl: { rejectUnauthorized: false } }),
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
    };
  } catch {
    const isLocal = /@(localhost|127\.0\.0\.1|\[::1\])/i.test(rawUrl);
    return {
      connectionString: rawUrl,
      ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
    };
  }
}

export function isPostgresDatabase(): boolean {
  return isPostgresUrl(getConfiguredDatabaseUrl());
}

/**
 * Rewrites SQLite-style `?` parameter placeholders to PostgreSQL `$1, $2, ...`
 * when running against PostgreSQL (skipping single-quoted string literals).
 */
export function formatSqlParams(sql: string): string {
  if (!isPostgresDatabase()) return sql;
  let paramIndex = 0;
  let inSingleQuote = false;
  let result = '';

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      result += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        result += sql[i + 1];
        i++;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (ch === '?' && !inSingleQuote) {
      paramIndex += 1;
      result += `$${paramIndex}`;
    } else {
      result += ch;
    }
  }

  return result;
}

/**
 * Builds a Prisma `contains` filter that is case-insensitive on both SQLite and PostgreSQL.
 */
export function insensitiveContains(value: string): { contains: string } {
  if (isPostgresDatabase()) {
    return { contains: value, mode: 'insensitive' } as unknown as { contains: string };
  }
  return { contains: value };
}

function resolveDatabaseUrl(): string {
  const configured = getConfiguredDatabaseUrl();
  if (configured) {
    if (configured.startsWith('file:')) {
      const rawPath = configured.slice('file:'.length);
      const resolved = path.isAbsolute(rawPath)
        ? rawPath
        : path.resolve(/*turbopackIgnore: true*/ process.cwd(), rawPath);
      return `file:${resolved}`;
    }
    return configured;
  }

  // On Vercel serverless functions, the bundled project directory is read-only.
  // Without a PostgreSQL URL env var, fall back to a temporary /tmp SQLite copy.
  if (process.env.VERCEL) {
    console.warn(
      'WARNING: No PostgreSQL connection env var (POSTGRES_PRISMA_URL / POSTGRES_URL / DATABASE_URL) is set on Vercel. Falling back to ephemeral /tmp/dev.db.'
    );
    const tmpDbPath = '/tmp/dev.db';
    if (!fs.existsSync(tmpDbPath)) {
      const bundledDbPath = path.join(process.cwd(), 'prisma', 'dev.db');
      if (fs.existsSync(bundledDbPath)) {
        fs.copyFileSync(bundledDbPath, tmpDbPath);
      }
    }
    return `file:${tmpDbPath}`;
  }

  const defaultPath = path.join(process.cwd(), 'prisma', 'dev.db');
  return `file:${defaultPath}`;
}

const databaseUrl = resolveDatabaseUrl();
const usingPostgres = isPostgresUrl(databaseUrl);

if (!global.prisma) {
  if (usingPostgres) {
    const pool = global.__bttcPgPool ?? new Pool(buildPgPoolConfig(databaseUrl));
    global.__bttcPgPool = pool;
    const adapter = new PrismaPg(pool);
    global.prisma = new PrismaClient({ adapter });
  } else {
    const adapter = new PrismaBetterSqlite3({ url: databaseUrl });
    global.prisma = new PrismaClient({ adapter });
  }
}

const prisma = global.prisma;

if (!usingPostgres && !global.__bttcSqliteConfigured && databaseUrl.startsWith('file:')) {
  global.__bttcSqliteConfigured = true;
  void (async () => {
    try {
      await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
      await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;');
      await prisma.$queryRawUnsafe('PRAGMA synchronous = NORMAL;');
      await prisma.$queryRawUnsafe('PRAGMA foreign_keys = ON;');
    } catch (err) {
      console.warn('SQLite pragma configuration warning:', err instanceof Error ? err.message : err);
    }
  })();
}

export { prisma };
export * from '../generated/prisma/client';

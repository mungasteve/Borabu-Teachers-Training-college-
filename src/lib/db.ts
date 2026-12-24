import fs from 'fs';
import path from 'path';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../generated/prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
  var __bttcSqliteConfigured: boolean | undefined;
}

function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();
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
  // Copy the bundled SQLite database to /tmp/dev.db on cold start so writes succeed.
  if (process.env.VERCEL) {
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

if (!global.prisma) {
  const adapter = new PrismaBetterSqlite3({ url: databaseUrl });
  global.prisma = new PrismaClient({ adapter });
}

const prisma = global.prisma;

if (!global.__bttcSqliteConfigured && databaseUrl.startsWith('file:')) {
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

import crypto from 'crypto';
import { formatSqlParams, prisma } from '@/lib/db';
import {
  DEFAULT_COLLEGE_PROFILE,
  DEFAULT_FAQS,
  DEFAULT_FEE_STRUCTURE,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_LEADERSHIP_DIRECTORY,
  DEFAULT_NEWS_ARTICLES,
  isSafePublicUrl,
  type CollegeProfileContent,
  type FaqEntry,
  type FeeScheduleContent,
  type GalleryEntry,
  type LeadershipMember,
  type NewsArticleRecord,
  type PublicSiteContent,
  type SiteSectionKey,
} from '@/lib/siteContentTypes';

export * from '@/lib/siteContentTypes';

let initialized = false;

export async function ensureSiteContentTables(): Promise<void> {
  if (initialized) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "NewsArticle" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "title" TEXT NOT NULL,
      "category" TEXT NOT NULL DEFAULT 'General',
      "dateLabel" TEXT NOT NULL,
      "excerpt" TEXT NOT NULL,
      "body" TEXT NOT NULL DEFAULT '',
      "ctaLabel" TEXT NOT NULL DEFAULT 'Read More',
      "ctaHref" TEXT NOT NULL DEFAULT '/news',
      "isPublished" INTEGER NOT NULL DEFAULT 1,
      "createdById" TEXT,
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "SiteContent" (
      "key" TEXT NOT NULL PRIMARY KEY,
      "value" TEXT NOT NULL,
      "updatedById" TEXT,
      "updatedAt" TEXT NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "MediaAsset" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "fileName" TEXT NOT NULL,
      "mimeType" TEXT NOT NULL,
      "sizeBytes" INTEGER NOT NULL,
      "data" TEXT NOT NULL,
      "uploadedById" TEXT,
      "createdAt" TEXT NOT NULL
    )
  `);

  // Seed initial news articles once if the table is completely empty
  const countRows = (await prisma.$queryRawUnsafe(
    `SELECT COUNT(*) as cnt FROM "NewsArticle"`
  )) as Array<{ cnt: number | bigint }>;
  const existingCount = Number(countRows[0]?.cnt ?? 0);

  if (existingCount === 0) {
    const now = new Date().toISOString();
    for (let i = 0; i < DEFAULT_NEWS_ARTICLES.length; i++) {
      const art = DEFAULT_NEWS_ARTICLES[i];
      const ts = new Date(Date.now() - i * 1000).toISOString();
      await prisma.$executeRawUnsafe(
        formatSqlParams(`INSERT INTO "NewsArticle" (
          "id", "title", "category", "dateLabel", "excerpt", "body",
          "ctaLabel", "ctaHref", "isPublished", "createdById", "createdAt", "updatedAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
        crypto.randomUUID(),
        art.title,
        art.category,
        art.dateLabel,
        art.excerpt,
        art.body,
        art.ctaLabel,
        art.ctaHref,
        art.isPublished ? 1 : 0,
        null,
        ts,
        now
      );
    }
  }

  initialized = true;
}

interface RawNewsRow {
  id: string;
  title: string;
  category: string;
  dateLabel: string;
  excerpt: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  isPublished: number | boolean;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapNewsRow(row: RawNewsRow): NewsArticleRecord {
  return {
    ...row,
    isPublished: Boolean(row.isPublished),
  };
}

export async function listNews(options?: {
  includeUnpublished?: boolean;
  category?: string;
}): Promise<NewsArticleRecord[]> {
  await ensureSiteContentTables();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (!options?.includeUnpublished) {
    clauses.push(`"isPublished" = 1`);
  }
  if (options?.category && options.category !== 'all') {
    clauses.push(`"category" = ?`);
    params.push(options.category);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = (await prisma.$queryRawUnsafe(
    formatSqlParams(`SELECT * FROM "NewsArticle" ${whereSql} ORDER BY "createdAt" DESC`),
    ...params
  )) as RawNewsRow[];
  return rows.map(mapNewsRow);
}

export async function getNewsById(id: string): Promise<NewsArticleRecord | null> {
  await ensureSiteContentTables();
  const rows = (await prisma.$queryRawUnsafe(
    formatSqlParams(`SELECT * FROM "NewsArticle" WHERE "id" = ? LIMIT 1`),
    id
  )) as RawNewsRow[];
  return rows[0] ? mapNewsRow(rows[0]) : null;
}

export async function createNews(
  data: Omit<NewsArticleRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<NewsArticleRecord> {
  await ensureSiteContentTables();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await prisma.$executeRawUnsafe(
    formatSqlParams(`INSERT INTO "NewsArticle" (
      "id", "title", "category", "dateLabel", "excerpt", "body",
      "ctaLabel", "ctaHref", "isPublished", "createdById", "createdAt", "updatedAt"
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    id,
    data.title,
    data.category,
    data.dateLabel,
    data.excerpt,
    data.body,
    data.ctaLabel,
    data.ctaHref,
    data.isPublished ? 1 : 0,
    data.createdById,
    now,
    now
  );

  return { id, ...data, createdAt: now, updatedAt: now };
}

export async function updateNews(
  id: string,
  data: Partial<Omit<NewsArticleRecord, 'id' | 'createdById' | 'createdAt' | 'updatedAt'>>
): Promise<NewsArticleRecord | null> {
  await ensureSiteContentTables();
  const existing = await getNewsById(id);
  if (!existing) return null;

  const merged = {
    title: data.title ?? existing.title,
    category: data.category ?? existing.category,
    dateLabel: data.dateLabel ?? existing.dateLabel,
    excerpt: data.excerpt ?? existing.excerpt,
    body: data.body ?? existing.body,
    ctaLabel: data.ctaLabel ?? existing.ctaLabel,
    ctaHref: data.ctaHref ?? existing.ctaHref,
    isPublished: data.isPublished ?? existing.isPublished,
  };
  const now = new Date().toISOString();

  await prisma.$executeRawUnsafe(
    formatSqlParams(`UPDATE "NewsArticle" SET
      "title" = ?, "category" = ?, "dateLabel" = ?, "excerpt" = ?, "body" = ?,
      "ctaLabel" = ?, "ctaHref" = ?, "isPublished" = ?, "updatedAt" = ?
     WHERE "id" = ?`),
    merged.title,
    merged.category,
    merged.dateLabel,
    merged.excerpt,
    merged.body,
    merged.ctaLabel,
    merged.ctaHref,
    merged.isPublished ? 1 : 0,
    now,
    id
  );

  return { ...existing, ...merged, updatedAt: now };
}

export async function deleteNews(id: string): Promise<boolean> {
  await ensureSiteContentTables();
  const existing = await getNewsById(id);
  if (!existing) return false;
  await prisma.$executeRawUnsafe(formatSqlParams(`DELETE FROM "NewsArticle" WHERE "id" = ?`), id);
  return true;
}

const SECTION_DEFAULTS: Record<SiteSectionKey, unknown> = {
  fee_structure: DEFAULT_FEE_STRUCTURE,
  college_profile: DEFAULT_COLLEGE_PROFILE,
  leadership_directory: DEFAULT_LEADERSHIP_DIRECTORY,
  faqs_list: DEFAULT_FAQS,
  gallery_items: DEFAULT_GALLERY_ITEMS,
};

export async function getSiteSection<T>(key: SiteSectionKey): Promise<T> {
  await ensureSiteContentTables();
  const rows = (await prisma.$queryRawUnsafe(
    formatSqlParams(`SELECT "value" FROM "SiteContent" WHERE "key" = ? LIMIT 1`),
    key
  )) as Array<{ value: string }>;

  if (!rows[0]) {
    return SECTION_DEFAULTS[key] as T;
  }

  try {
    return JSON.parse(rows[0].value) as T;
  } catch {
    return SECTION_DEFAULTS[key] as T;
  }
}

export async function setSiteSection(
  key: SiteSectionKey,
  value: unknown,
  updatedById: string | null
): Promise<string> {
  await ensureSiteContentTables();
  const now = new Date().toISOString();
  const serialized = JSON.stringify(value);

  await prisma.$executeRawUnsafe(
    formatSqlParams(`INSERT INTO "SiteContent" ("key", "value", "updatedById", "updatedAt")
     VALUES (?, ?, ?, ?)
     ON CONFLICT("key") DO UPDATE SET
       "value" = excluded."value",
       "updatedById" = excluded."updatedById",
       "updatedAt" = excluded."updatedAt"`),
    key,
    serialized,
    updatedById,
    now
  );

  return now;
}

export async function getPublicSiteContent(): Promise<PublicSiteContent> {
  const [feeStructure, collegeProfile, leadership, faqs, gallery] = await Promise.all([
    getSiteSection<FeeScheduleContent>('fee_structure'),
    getSiteSection<CollegeProfileContent>('college_profile'),
    getSiteSection<LeadershipMember[]>('leadership_directory'),
    getSiteSection<FaqEntry[]>('faqs_list'),
    getSiteSection<GalleryEntry[]>('gallery_items'),
  ]);

  return { feeStructure, collegeProfile, leadership, faqs, gallery };
}

export async function saveMediaAsset(input: {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  uploadedById: string | null;
}): Promise<{ id: string; url: string; fileName: string; mimeType: string; sizeBytes: number }> {
  await ensureSiteContentTables();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const base64Data = input.buffer.toString('base64');

  await prisma.$executeRawUnsafe(
    formatSqlParams(`INSERT INTO "MediaAsset" ("id", "fileName", "mimeType", "sizeBytes", "data", "uploadedById", "createdAt")
     VALUES (?, ?, ?, ?, ?, ?, ?)`),
    id,
    input.fileName,
    input.mimeType,
    input.buffer.byteLength,
    base64Data,
    input.uploadedById,
    now
  );

  return {
    id,
    url: `/api/media/${id}`,
    fileName: input.fileName,
    mimeType: input.mimeType,
    sizeBytes: input.buffer.byteLength,
  };
}

export async function getMediaAsset(id: string): Promise<{
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
} | null> {
  await ensureSiteContentTables();
  const rows = (await prisma.$queryRawUnsafe(
    formatSqlParams(`SELECT "id", "fileName", "mimeType", "sizeBytes", "data" FROM "MediaAsset" WHERE "id" = ? LIMIT 1`),
    id
  )) as Array<{
    id: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    data: string;
  }>;

  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    fileName: rows[0].fileName,
    mimeType: rows[0].mimeType,
    sizeBytes: rows[0].sizeBytes,
    buffer: Buffer.from(rows[0].data, 'base64'),
  };
}

export { isSafePublicUrl };

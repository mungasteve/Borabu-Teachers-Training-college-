import { formatSqlParams, prisma } from '@/lib/db';
import crypto from 'crypto';
import type { TenderRecord } from '@/lib/tenderTypes';

export * from '@/lib/tenderTypes';

let tableInitialized = false;

export async function ensureTendersTable(): Promise<void> {
  if (tableInitialized) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Tender" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "referenceNo" TEXT NOT NULL UNIQUE,
      "title" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'open',
      "summary" TEXT NOT NULL,
      "requirements" TEXT NOT NULL DEFAULT '',
      "eligibility" TEXT NOT NULL DEFAULT 'Open to All Qualified Bidders',
      "tenderFee" TEXT NOT NULL DEFAULT 'Free Download / KES 1,000 Hard Copy',
      "closingDate" TEXT NOT NULL,
      "openingVenue" TEXT NOT NULL DEFAULT 'Borabu Teachers Training College Boardroom, Main Campus',
      "submissionInstructions" TEXT NOT NULL DEFAULT '',
      "documentUrl" TEXT NOT NULL DEFAULT '',
      "contactPerson" TEXT NOT NULL DEFAULT 'Procurement Office',
      "contactEmail" TEXT NOT NULL DEFAULT 'info@borabuttc.ac.ke',
      "contactPhone" TEXT NOT NULL DEFAULT '0746 211 764',
      "createdById" TEXT,
      "createdAt" TEXT NOT NULL,
      "updatedAt" TEXT NOT NULL
    )
  `);
  tableInitialized = true;
}

export async function listTenders(filters?: {
  status?: string;
  category?: string;
  search?: string;
}): Promise<TenderRecord[]> {
  await ensureTendersTable();

  const clauses: string[] = [];
  const params: string[] = [];

  if (filters?.status && filters.status !== 'all') {
    clauses.push(`"status" = ?`);
    params.push(filters.status);
  }
  if (filters?.category && filters.category !== 'all') {
    clauses.push(`"category" = ?`);
    params.push(filters.category);
  }
  if (filters?.search && filters.search.trim()) {
    const pattern = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push(
      `(LOWER("title") LIKE ? OR LOWER("referenceNo") LIKE ? OR LOWER("summary") LIKE ? OR LOWER("category") LIKE ?)`
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const sql = `SELECT * FROM "Tender" ${whereSql} ORDER BY CASE "status" WHEN 'open' THEN 0 WHEN 'awarded' THEN 1 WHEN 'closed' THEN 2 ELSE 3 END, "createdAt" DESC`;

  const rows = (await prisma.$queryRawUnsafe(formatSqlParams(sql), ...params)) as TenderRecord[];
  return rows;
}

export async function getTenderById(id: string): Promise<TenderRecord | null> {
  await ensureTendersTable();
  const rows = (await prisma.$queryRawUnsafe(
    formatSqlParams(`SELECT * FROM "Tender" WHERE "id" = ? LIMIT 1`),
    id
  )) as TenderRecord[];
  return rows[0] || null;
}

export async function createTender(
  data: Omit<TenderRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<TenderRecord> {
  await ensureTendersTable();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await prisma.$executeRawUnsafe(
    formatSqlParams(`INSERT INTO "Tender" (
      "id", "referenceNo", "title", "category", "status", "summary", "requirements",
      "eligibility", "tenderFee", "closingDate", "openingVenue", "submissionInstructions",
      "documentUrl", "contactPerson", "contactEmail", "contactPhone", "createdById",
      "createdAt", "updatedAt"
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    id,
    data.referenceNo,
    data.title,
    data.category,
    data.status,
    data.summary,
    data.requirements,
    data.eligibility,
    data.tenderFee,
    data.closingDate,
    data.openingVenue,
    data.submissionInstructions,
    data.documentUrl,
    data.contactPerson,
    data.contactEmail,
    data.contactPhone,
    data.createdById,
    now,
    now
  );

  return { id, ...data, createdAt: now, updatedAt: now };
}

export async function updateTender(
  id: string,
  data: Partial<Omit<TenderRecord, 'id' | 'createdAt' | 'updatedAt' | 'createdById'>>
): Promise<TenderRecord | null> {
  await ensureTendersTable();
  const existing = await getTenderById(id);
  if (!existing) return null;

  const merged = {
    referenceNo: data.referenceNo ?? existing.referenceNo,
    title: data.title ?? existing.title,
    category: data.category ?? existing.category,
    status: data.status ?? existing.status,
    summary: data.summary ?? existing.summary,
    requirements: data.requirements ?? existing.requirements,
    eligibility: data.eligibility ?? existing.eligibility,
    tenderFee: data.tenderFee ?? existing.tenderFee,
    closingDate: data.closingDate ?? existing.closingDate,
    openingVenue: data.openingVenue ?? existing.openingVenue,
    submissionInstructions: data.submissionInstructions ?? existing.submissionInstructions,
    documentUrl: data.documentUrl ?? existing.documentUrl,
    contactPerson: data.contactPerson ?? existing.contactPerson,
    contactEmail: data.contactEmail ?? existing.contactEmail,
    contactPhone: data.contactPhone ?? existing.contactPhone,
  };
  const now = new Date().toISOString();

  await prisma.$executeRawUnsafe(
    formatSqlParams(`UPDATE "Tender" SET
      "referenceNo" = ?, "title" = ?, "category" = ?, "status" = ?, "summary" = ?,
      "requirements" = ?, "eligibility" = ?, "tenderFee" = ?, "closingDate" = ?,
      "openingVenue" = ?, "submissionInstructions" = ?, "documentUrl" = ?,
      "contactPerson" = ?, "contactEmail" = ?, "contactPhone" = ?, "updatedAt" = ?
     WHERE "id" = ?`),
    merged.referenceNo,
    merged.title,
    merged.category,
    merged.status,
    merged.summary,
    merged.requirements,
    merged.eligibility,
    merged.tenderFee,
    merged.closingDate,
    merged.openingVenue,
    merged.submissionInstructions,
    merged.documentUrl,
    merged.contactPerson,
    merged.contactEmail,
    merged.contactPhone,
    now,
    id
  );

  return { ...existing, ...merged, updatedAt: now };
}

export async function deleteTender(id: string): Promise<boolean> {
  await ensureTendersTable();
  const existing = await getTenderById(id);
  if (!existing) return false;
  await prisma.$executeRawUnsafe(formatSqlParams(`DELETE FROM "Tender" WHERE "id" = ?`), id);
  return true;
}

export function isValidDocumentUrl(url: string): boolean {
  if (!url.trim()) return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

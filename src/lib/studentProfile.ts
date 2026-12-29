import { formatSqlParams, isPostgresDatabase, prisma } from '@/lib/db';
import { type StudentExtendedProfile } from '@/lib/studentProfileTypes';

export * from '@/lib/studentProfileTypes';

let initialized = false;

export async function ensureStudentProfileTable(): Promise<void> {
  if (initialized) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "StudentProfile" (
      "userId" TEXT NOT NULL PRIMARY KEY,
      "dateOfBirth" TEXT NOT NULL DEFAULT '',
      "gender" TEXT NOT NULL DEFAULT '',
      "idNumber" TEXT NOT NULL DEFAULT '',
      "nationality" TEXT NOT NULL DEFAULT 'Kenyan',
      "county" TEXT NOT NULL DEFAULT '',
      "subCounty" TEXT NOT NULL DEFAULT '',
      "altPhone" TEXT NOT NULL DEFAULT '',
      "bio" TEXT NOT NULL DEFAULT '',
      "highSchool" TEXT NOT NULL DEFAULT '',
      "kcseIndexNo" TEXT NOT NULL DEFAULT '',
      "kcseYear" TEXT NOT NULL DEFAULT '',
      "kcseMeanGrade" TEXT NOT NULL DEFAULT '',
      "pwdStatus" TEXT NOT NULL DEFAULT 'No',
      "pwdDetails" TEXT NOT NULL DEFAULT '',
      "kinEmail" TEXT NOT NULL DEFAULT '',
      "avatarData" TEXT,
      "avatarMimeType" TEXT,
      "avatarUpdatedAt" TEXT,
      "updatedAt" TEXT NOT NULL
    )
  `);

  // Lock down direct PostgREST access when running against Supabase PostgreSQL
  if (isPostgresDatabase()) {
    try {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "StudentProfile" ENABLE ROW LEVEL SECURITY`
      );
    } catch (err) {
      console.warn('RLS check for StudentProfile skipped:', err instanceof Error ? err.message : err);
    }
  }

  initialized = true;
}

interface RawStudentProfileRow {
  userId: string;
  dateOfBirth: string | null;
  gender: string | null;
  idNumber: string | null;
  nationality: string | null;
  county: string | null;
  subCounty: string | null;
  altPhone: string | null;
  bio: string | null;
  highSchool: string | null;
  kcseIndexNo: string | null;
  kcseYear: string | null;
  kcseMeanGrade: string | null;
  pwdStatus: string | null;
  pwdDetails: string | null;
  kinEmail: string | null;
  avatarMimeType: string | null;
  avatarUpdatedAt: string | null;
  updatedAt: string | null;
}

const EMPTY_PROFILE: StudentExtendedProfile = {
  dateOfBirth: '',
  gender: '',
  idNumber: '',
  nationality: 'Kenyan',
  county: '',
  subCounty: '',
  altPhone: '',
  bio: '',
  highSchool: '',
  kcseIndexNo: '',
  kcseYear: '',
  kcseMeanGrade: '',
  pwdStatus: 'No',
  pwdDetails: '',
  kinEmail: '',
  hasAvatar: false,
  avatarUrl: null,
  avatarUpdatedAt: null,
  updatedAt: null,
};

export function buildAvatarUrl(userId: string, updatedAt: string | null, viewerIsSelf = true): string | null {
  if (!updatedAt) return null;
  const ts = encodeURIComponent(updatedAt);
  return viewerIsSelf
    ? `/api/auth/profile/avatar?v=${ts}`
    : `/api/auth/profile/avatar?userId=${encodeURIComponent(userId)}&v=${ts}`;
}

export async function getStudentProfile(userId: string): Promise<StudentExtendedProfile> {
  await ensureStudentProfileTable();

  const rows = (await prisma.$queryRawUnsafe(
    formatSqlParams(
      `SELECT
        "userId", "dateOfBirth", "gender", "idNumber", "nationality",
        "county", "subCounty", "altPhone", "bio", "highSchool",
        "kcseIndexNo", "kcseYear", "kcseMeanGrade", "pwdStatus",
        "pwdDetails", "kinEmail", "avatarMimeType", "avatarUpdatedAt", "updatedAt"
      FROM "StudentProfile"
      WHERE "userId" = ?
      LIMIT 1`
    ),
    userId
  )) as RawStudentProfileRow[];

  const row = rows[0];
  if (!row) {
    return { ...EMPTY_PROFILE };
  }

  const hasAvatar = Boolean(row.avatarMimeType && row.avatarUpdatedAt);

  return {
    dateOfBirth: row.dateOfBirth || '',
    gender: row.gender || '',
    idNumber: row.idNumber || '',
    nationality: row.nationality || 'Kenyan',
    county: row.county || '',
    subCounty: row.subCounty || '',
    altPhone: row.altPhone || '',
    bio: row.bio || '',
    highSchool: row.highSchool || '',
    kcseIndexNo: row.kcseIndexNo || '',
    kcseYear: row.kcseYear || '',
    kcseMeanGrade: row.kcseMeanGrade || '',
    pwdStatus: row.pwdStatus || 'No',
    pwdDetails: row.pwdDetails || '',
    kinEmail: row.kinEmail || '',
    hasAvatar,
    avatarUrl: hasAvatar ? buildAvatarUrl(userId, row.avatarUpdatedAt, true) : null,
    avatarUpdatedAt: row.avatarUpdatedAt || null,
    updatedAt: row.updatedAt || null,
  };
}

export type UpsertStudentProfileInput = Partial<
  Omit<StudentExtendedProfile, 'hasAvatar' | 'avatarUrl' | 'avatarUpdatedAt' | 'updatedAt'>
>;

export async function upsertStudentProfile(
  userId: string,
  input: UpsertStudentProfileInput
): Promise<StudentExtendedProfile> {
  await ensureStudentProfileTable();
  const current = await getStudentProfile(userId);
  const now = new Date().toISOString();

  const merged = {
    dateOfBirth: input.dateOfBirth ?? current.dateOfBirth,
    gender: input.gender ?? current.gender,
    idNumber: input.idNumber ?? current.idNumber,
    nationality: input.nationality ?? (current.nationality || 'Kenyan'),
    county: input.county ?? current.county,
    subCounty: input.subCounty ?? current.subCounty,
    altPhone: input.altPhone ?? current.altPhone,
    bio: input.bio ?? current.bio,
    highSchool: input.highSchool ?? current.highSchool,
    kcseIndexNo: input.kcseIndexNo ?? current.kcseIndexNo,
    kcseYear: input.kcseYear ?? current.kcseYear,
    kcseMeanGrade: input.kcseMeanGrade ?? current.kcseMeanGrade,
    pwdStatus: input.pwdStatus ?? (current.pwdStatus || 'No'),
    pwdDetails: input.pwdDetails ?? current.pwdDetails,
    kinEmail: input.kinEmail ?? current.kinEmail,
  };

  await prisma.$executeRawUnsafe(
    formatSqlParams(`INSERT INTO "StudentProfile" (
      "userId", "dateOfBirth", "gender", "idNumber", "nationality",
      "county", "subCounty", "altPhone", "bio", "highSchool",
      "kcseIndexNo", "kcseYear", "kcseMeanGrade", "pwdStatus",
      "pwdDetails", "kinEmail", "updatedAt"
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT("userId") DO UPDATE SET
      "dateOfBirth" = excluded."dateOfBirth",
      "gender" = excluded."gender",
      "idNumber" = excluded."idNumber",
      "nationality" = excluded."nationality",
      "county" = excluded."county",
      "subCounty" = excluded."subCounty",
      "altPhone" = excluded."altPhone",
      "bio" = excluded."bio",
      "highSchool" = excluded."highSchool",
      "kcseIndexNo" = excluded."kcseIndexNo",
      "kcseYear" = excluded."kcseYear",
      "kcseMeanGrade" = excluded."kcseMeanGrade",
      "pwdStatus" = excluded."pwdStatus",
      "pwdDetails" = excluded."pwdDetails",
      "kinEmail" = excluded."kinEmail",
      "updatedAt" = excluded."updatedAt"`),
    userId,
    merged.dateOfBirth,
    merged.gender,
    merged.idNumber,
    merged.nationality,
    merged.county,
    merged.subCounty,
    merged.altPhone,
    merged.bio,
    merged.highSchool,
    merged.kcseIndexNo,
    merged.kcseYear,
    merged.kcseMeanGrade,
    merged.pwdStatus,
    merged.pwdDetails,
    merged.kinEmail,
    now
  );

  return getStudentProfile(userId);
}

export async function saveStudentAvatar(
  userId: string,
  buffer: Buffer,
  mimeType: string
): Promise<{ avatarUrl: string; avatarUpdatedAt: string }> {
  await ensureStudentProfileTable();
  const now = new Date().toISOString();
  const base64Data = buffer.toString('base64');

  await prisma.$executeRawUnsafe(
    formatSqlParams(`INSERT INTO "StudentProfile" (
      "userId", "avatarData", "avatarMimeType", "avatarUpdatedAt", "updatedAt"
    ) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT("userId") DO UPDATE SET
      "avatarData" = excluded."avatarData",
      "avatarMimeType" = excluded."avatarMimeType",
      "avatarUpdatedAt" = excluded."avatarUpdatedAt",
      "updatedAt" = excluded."updatedAt"`),
    userId,
    base64Data,
    mimeType,
    now,
    now
  );

  return {
    avatarUrl: `/api/auth/profile/avatar?v=${encodeURIComponent(now)}`,
    avatarUpdatedAt: now,
  };
}

export async function clearStudentAvatar(userId: string): Promise<void> {
  await ensureStudentProfileTable();
  const now = new Date().toISOString();

  await prisma.$executeRawUnsafe(
    formatSqlParams(`UPDATE "StudentProfile"
      SET "avatarData" = NULL, "avatarMimeType" = NULL, "avatarUpdatedAt" = NULL, "updatedAt" = ?
      WHERE "userId" = ?`),
    now,
    userId
  );
}

export async function getStudentAvatar(userId: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  updatedAt: string;
} | null> {
  await ensureStudentProfileTable();
  const rows = (await prisma.$queryRawUnsafe(
    formatSqlParams(`SELECT "avatarData", "avatarMimeType", "avatarUpdatedAt"
      FROM "StudentProfile"
      WHERE "userId" = ?
      LIMIT 1`),
    userId
  )) as Array<{
    avatarData: string | null;
    avatarMimeType: string | null;
    avatarUpdatedAt: string | null;
  }>;

  const row = rows[0];
  if (!row?.avatarData || !row.avatarMimeType) return null;

  return {
    buffer: Buffer.from(row.avatarData, 'base64'),
    mimeType: row.avatarMimeType,
    updatedAt: row.avatarUpdatedAt || '',
  };
}

// Safe, idempotent PostgreSQL seed script.
// Inserts Borabu TTC programmes, staff accounts, and initial news items ONLY if missing.
// Never deletes or overwrites existing student accounts or applications.
//
// Usage:
//   DATABASE_URL="postgresql://..." SEED_ADMIN_PASSWORD="..." SEED_OFFICER_PASSWORD="..." node prisma/seed-postgres.mjs

import 'dotenv/config';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import pg from 'pg';

const connectionString =
  process.env.DIRECT_URL?.trim() ||
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  process.env.POSTGRES_URL_NON_POOLING?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  process.env.POSTGRES_PRISMA_URL?.trim() ||
  process.env.POSTGRES_URL?.trim();

if (!connectionString || (!connectionString.startsWith('postgres://') && !connectionString.startsWith('postgresql://'))) {
  console.error('Error: Set DATABASE_URL (or DIRECT_URL) to a valid postgresql:// connection string.');
  process.exit(1);
}

const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
const officerPassword = process.env.SEED_OFFICER_PASSWORD?.trim();

if (!adminPassword || !officerPassword) {
  console.error(
    'Error: Provide SEED_ADMIN_PASSWORD and SEED_OFFICER_PASSWORD environment variables (min 12 chars) so default staff accounts are not created with weak hardcoded passwords.'
  );
  process.exit(1);
}

if (adminPassword.length < 12 || officerPassword.length < 12) {
  console.error('Error: SEED_ADMIN_PASSWORD and SEED_OFFICER_PASSWORD must each be at least 12 characters.');
  process.exit(1);
}

const programmesData = [
  {
    name: 'Diploma in Primary Teacher Education (DPTE)',
    code: 'DPTE',
    level: 'Diploma',
    duration: '3 Years (9 Terms)',
    intakeCapacity: 250,
    intakePeriod: 'September / May',
    isActive: true,
    minGradeRequirement: JSON.stringify({
      meanGrade: 'C',
      subjects: { english: 'C', kiswahili: 'C', mathematics: 'C' },
    }),
    feesStructure: JSON.stringify([
      { semester: 'Year 1 Term 1', tuition: 18500, boarding: 12000, activity: 2500, total: 33000 },
      { semester: 'Year 1 Term 2', tuition: 16500, boarding: 12000, activity: 1000, total: 29500 },
      { semester: 'Year 1 Term 3', tuition: 16500, boarding: 12000, activity: 1000, total: 29500 },
      { semester: 'Year 2 Term 1 (Teaching Practice 1)', tuition: 18500, boarding: 12000, activity: 3500, total: 34000 },
      { semester: 'Year 2 Term 2', tuition: 16500, boarding: 12000, activity: 1000, total: 29500 },
      { semester: 'Year 2 Term 3 (Teaching Practice 2)', tuition: 18500, boarding: 12000, activity: 3500, total: 34000 },
      { semester: 'Year 3 Term 1', tuition: 18500, boarding: 12000, activity: 2000, total: 32500 },
      { semester: 'Year 3 Term 2 (Final Practicum)', tuition: 18500, boarding: 12000, activity: 3500, total: 34000 },
      { semester: 'Year 3 Term 3 (KNEC Assessments)', tuition: 16500, boarding: 12000, activity: 2500, total: 31000 },
    ]),
  },
  {
    name: 'Diploma in Early Childhood Teacher Education (DECTE)',
    code: 'DECTE',
    level: 'Diploma',
    duration: '3 Years (9 Terms)',
    intakeCapacity: 160,
    intakePeriod: 'September / May',
    isActive: true,
    minGradeRequirement: JSON.stringify({
      meanGrade: 'C',
      subjects: { english: 'C', mathematics: 'D+' },
    }),
    feesStructure: JSON.stringify([
      { semester: 'Year 1 Term 1', tuition: 17500, boarding: 12000, activity: 2500, total: 32000 },
      { semester: 'Year 1 Term 2', tuition: 15500, boarding: 12000, activity: 1000, total: 28500 },
      { semester: 'Year 1 Term 3', tuition: 15500, boarding: 12000, activity: 1000, total: 28500 },
      { semester: 'Year 2 Term 1 (Practicum 1)', tuition: 17500, boarding: 12000, activity: 3000, total: 32500 },
      { semester: 'Year 2 Term 2', tuition: 15500, boarding: 12000, activity: 1000, total: 28500 },
      { semester: 'Year 2 Term 3 (Practicum 2)', tuition: 17500, boarding: 12000, activity: 3000, total: 32500 },
      { semester: 'Year 3 Term 1', tuition: 17500, boarding: 12000, activity: 1500, total: 31000 },
      { semester: 'Year 3 Term 2 (Final Practicum)', tuition: 17500, boarding: 12000, activity: 3000, total: 32500 },
      { semester: 'Year 3 Term 3 (KNEC Exam)', tuition: 15500, boarding: 12000, activity: 2000, total: 29500 },
    ]),
  },
  {
    name: 'Upgrade Diploma in Primary Teacher Education (UDPTE)',
    code: 'UDPTE',
    level: 'Diploma Upgrade',
    duration: '1 Year (4 Terms / School Holidays & Distance)',
    intakeCapacity: 200,
    intakePeriod: 'April / August / December',
    isActive: true,
    minGradeRequirement: JSON.stringify({ meanGrade: 'P1 Certificate', subjects: {} }),
    feesStructure: JSON.stringify([
      { semester: 'Term 1 (Holiday Module)', tuition: 16000, boarding: 6000, activity: 1500, total: 23500 },
      { semester: 'Term 2 (Holiday Module)', tuition: 16000, boarding: 6000, activity: 1000, total: 23000 },
      { semester: 'Term 3 (Teaching Practicum)', tuition: 18000, boarding: 6000, activity: 2500, total: 26500 },
      { semester: 'Term 4 (KNEC Evaluation)', tuition: 16000, boarding: 6000, activity: 1500, total: 23500 },
    ]),
  },
  {
    name: 'Upgrade Diploma in Early Childhood Teacher Education (UDECTE)',
    code: 'UDECTE',
    level: 'Diploma Upgrade',
    duration: '1 Year (4 Terms / School Holidays & Distance)',
    intakeCapacity: 150,
    intakePeriod: 'April / August / December',
    isActive: true,
    minGradeRequirement: JSON.stringify({ meanGrade: 'ECDE Certificate', subjects: {} }),
    feesStructure: JSON.stringify([
      { semester: 'Term 1 (Holiday Module)', tuition: 15000, boarding: 6000, activity: 1500, total: 22500 },
      { semester: 'Term 2 (Holiday Module)', tuition: 15000, boarding: 6000, activity: 1000, total: 22000 },
      { semester: 'Term 3 (Teaching Practicum)', tuition: 17000, boarding: 6000, activity: 2500, total: 25500 },
      { semester: 'Term 4 (KNEC Evaluation)', tuition: 15000, boarding: 6000, activity: 1500, total: 22500 },
    ]),
  },
  {
    name: 'Diploma in Secondary Teacher Education (DSTE - Junior School)',
    code: 'DSTE',
    level: 'Diploma',
    duration: '3 Years (9 Terms)',
    intakeCapacity: 180,
    intakePeriod: 'September / January',
    isActive: true,
    minGradeRequirement: JSON.stringify({
      meanGrade: 'C+',
      subjects: { subject1: 'C+', subject2: 'C+' },
    }),
    feesStructure: JSON.stringify([
      { semester: 'Year 1 Term 1', tuition: 19500, boarding: 12000, activity: 2500, total: 34000 },
      { semester: 'Year 1 Term 2', tuition: 17500, boarding: 12000, activity: 1000, total: 30500 },
      { semester: 'Year 1 Term 3', tuition: 17500, boarding: 12000, activity: 1000, total: 30500 },
      { semester: 'Year 2 Term 1 (TP Practicum 1)', tuition: 19500, boarding: 12000, activity: 3500, total: 35000 },
      { semester: 'Year 2 Term 2', tuition: 17500, boarding: 12000, activity: 1000, total: 30500 },
      { semester: 'Year 2 Term 3 (TP Practicum 2)', tuition: 19500, boarding: 12000, activity: 3500, total: 35000 },
      { semester: 'Year 3 Term 1', tuition: 19500, boarding: 12000, activity: 2000, total: 33500 },
      { semester: 'Year 3 Term 2 (Final Practicum)', tuition: 19500, boarding: 12000, activity: 3500, total: 35000 },
      { semester: 'Year 3 Term 3 (KNEC Exams)', tuition: 17500, boarding: 12000, activity: 2500, total: 32000 },
    ]),
  },
  {
    name: 'Diploma in Special Needs Education (SNE - Primary/Inclusive Option)',
    code: 'SNE',
    level: 'Diploma',
    duration: '2 Years (6 Terms)',
    intakeCapacity: 120,
    intakePeriod: 'September / January',
    isActive: true,
    minGradeRequirement: JSON.stringify({
      meanGrade: 'C',
      subjects: { english: 'C' },
    }),
    feesStructure: JSON.stringify([
      { semester: 'Year 1 Term 1', tuition: 18000, boarding: 12000, activity: 2500, total: 32500 },
      { semester: 'Year 1 Term 2', tuition: 16000, boarding: 12000, activity: 1000, total: 29000 },
      { semester: 'Year 1 Term 3', tuition: 16000, boarding: 12000, activity: 1000, total: 29000 },
      { semester: 'Year 2 Term 1 (Special School Practicum)', tuition: 19000, boarding: 12000, activity: 3500, total: 34500 },
      { semester: 'Year 2 Term 2', tuition: 16000, boarding: 12000, activity: 1000, total: 29000 },
      { semester: 'Year 2 Term 3 (Final Assessment)', tuition: 16000, boarding: 12000, activity: 2500, total: 30500 },
    ]),
  },
  {
    name: 'Certificate in Early Childhood Development Education (ECDE)',
    code: 'CECDE',
    level: 'Certificate',
    duration: '2 Years (6 Terms)',
    intakeCapacity: 140,
    intakePeriod: 'September / January / May',
    isActive: true,
    minGradeRequirement: JSON.stringify({
      meanGrade: 'D+',
      subjects: { english: 'D+' },
    }),
    feesStructure: JSON.stringify([
      { semester: 'Year 1 Term 1', tuition: 14000, boarding: 11000, activity: 2000, total: 27000 },
      { semester: 'Year 1 Term 2', tuition: 12500, boarding: 11000, activity: 1000, total: 24500 },
      { semester: 'Year 1 Term 3', tuition: 12500, boarding: 11000, activity: 1000, total: 24500 },
      { semester: 'Year 2 Term 1 (Teaching Practicum)', tuition: 15000, boarding: 11000, activity: 2500, total: 28500 },
      { semester: 'Year 2 Term 2', tuition: 12500, boarding: 11000, activity: 1000, total: 24500 },
      { semester: 'Year 2 Term 3 (KNEC Exam)', tuition: 12500, boarding: 11000, activity: 2000, total: 25500 },
    ]),
  },
  {
    name: 'Proficiency Certificate in CBC Pedagogical Approaches & Digital Literacy',
    code: 'CBC-PDL',
    level: 'Short Course',
    duration: '3 Months (Continuous / Weekends)',
    intakeCapacity: 100,
    intakePeriod: 'Monthly Intake',
    isActive: true,
    minGradeRequirement: JSON.stringify({ meanGrade: 'Open / Practicing Teacher', subjects: {} }),
    feesStructure: JSON.stringify([
      { semester: 'Module 1: CBC Rubrics & Formative Assessment', tuition: 8000, boarding: 0, activity: 1000, total: 9000 },
      { semester: 'Module 2: Educational Digital Tools & Interactive Media', tuition: 8000, boarding: 0, activity: 1000, total: 9000 },
    ]),
  },
  {
    name: 'Certificate in Educational Leadership, Management & School Governance',
    code: 'CELM',
    level: 'Short Course',
    duration: '6 Months (School Holidays)',
    intakeCapacity: 80,
    intakePeriod: 'April & August Holidays',
    isActive: true,
    minGradeRequirement: JSON.stringify({ meanGrade: 'Certificate/Diploma/Degree in Education', subjects: {} }),
    feesStructure: JSON.stringify([
      { semester: 'Term 1: Strategic Planning & Financial Governance', tuition: 12000, boarding: 5000, activity: 1000, total: 18000 },
      { semester: 'Term 2: Staff Appraisal (TPAD) & CBC Leadership', tuition: 12000, boarding: 5000, activity: 1000, total: 18000 },
    ]),
  },
  {
    name: 'Certificate in Guidance, Counseling & Child Protection in Schools',
    code: 'CGCP',
    level: 'Short Course',
    duration: '6 Months',
    intakeCapacity: 80,
    intakePeriod: 'April & August Holidays',
    isActive: true,
    minGradeRequirement: JSON.stringify({ meanGrade: 'D+', subjects: {} }),
    feesStructure: JSON.stringify([
      { semester: 'Term 1: Adolescent Psychology & Crisis Counseling', tuition: 11000, boarding: 5000, activity: 1000, total: 17000 },
      { semester: 'Term 2: Child Rights, Safety & Case Management', tuition: 11000, boarding: 5000, activity: 1000, total: 17000 },
    ]),
  },
];

async function run() {
  const pool = new pg.Pool({ connectionString });
  try {
    console.log('Seeding Borabu TTC programmes (skipping existing)...');
    for (const p of programmesData) {
      await pool.query(
        `INSERT INTO "Programme" (
          "id", "name", "code", "level", "duration",
          "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT ("code") DO NOTHING`,
        [
          crypto.randomUUID(),
          p.name,
          p.code,
          p.level,
          p.duration,
          p.minGradeRequirement,
          p.intakeCapacity,
          p.intakePeriod,
          p.isActive,
          p.feesStructure,
        ]
      );
    }

    console.log('Seeding staff accounts (skipping existing)...');
    const adminHash = await bcrypt.hash(adminPassword, 12);
    const officerHash = await bcrypt.hash(officerPassword, 12);
    const now = new Date();

    await pool.query(
      `INSERT INTO "User" (
        "id", "fullName", "email", "phone", "passwordHash", "role", "isVerified", "createdAt", "updatedAt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT ("email") DO NOTHING`,
      [
        crypto.randomUUID(),
        'Super Admin',
        'superadmin@borabuttc.ac.ke',
        '+254711223344',
        adminHash,
        'super_admin',
        true,
        now,
        now,
      ]
    );

    await pool.query(
      `INSERT INTO "User" (
        "id", "fullName", "email", "phone", "passwordHash", "role", "isVerified", "createdAt", "updatedAt"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT ("email") DO NOTHING`,
      [
        crypto.randomUUID(),
        'Nancy Kemunto (Admissions Registrar)',
        'officer@borabuttc.ac.ke',
        '+254722334455',
        officerHash,
        'admissions_officer',
        true,
        now,
        now,
      ]
    );

    const progCount = await pool.query('SELECT COUNT(*)::int AS c FROM "Programme"');
    const userCount = await pool.query('SELECT COUNT(*)::int AS c FROM "User"');
    console.log(
      `PostgreSQL seed complete. Programmes: ${progCount.rows[0].c}, Users: ${userCount.rows[0].c}`
    );
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

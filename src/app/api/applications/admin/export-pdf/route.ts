import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { insensitiveContains, prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, sanitizeString } from '@/lib/security';
import {
  generateAdmissionsQueueReportPdf,
  type AdmissionsReportRow,
} from '@/lib/admissionsReportPdf';

const STAFF_ROLES = ['admissions_officer', 'admin', 'super_admin'];
const ALLOWED_STATUSES = new Set([
  'All',
  'submitted',
  'letter_issued',
  'rejected',
  'eligibility_failed',
  'draft',
]);

const STATUS_LABELS: Record<string, string> = {
  All: 'All Applications',
  submitted: 'Submitted (Pending Review)',
  letter_issued: 'Admitted (Letter Issued)',
  rejected: 'Rejected',
  eligibility_failed: 'Ineligible (Auto-Failed)',
  draft: 'Drafts',
};

export async function GET(req: Request) {
  const rl = checkRateLimit(req, {
    limit: 15,
    windowMs: 60 * 1000,
    keyPrefix: 'rl:admin-export-pdf',
  });
  if (!rl.allowed && rl.errorResponse) {
    return rl.errorResponse;
  }

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (!STAFF_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden: Staff privileges required.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const rawStatus = searchParams.get('status') || 'All';
    const status = ALLOWED_STATUSES.has(rawStatus) ? rawStatus : 'All';
    const rawProgrammeId = searchParams.get('programmeId') || 'All';
    const programmeId = rawProgrammeId.trim() || 'All';
    const search = sanitizeString(searchParams.get('search') || '').slice(0, 120);

    const whereClause: Record<string, unknown> = {};

    if (status !== 'All') {
      whereClause.status = status;
    }

    let filterProgrammeLabel = 'All Courses';
    if (programmeId !== 'All') {
      whereClause.programmeId = programmeId;
      const prog = await prisma.programme.findUnique({
        where: { id: programmeId },
        select: { code: true, name: true },
      });
      if (prog) {
        filterProgrammeLabel = `${prog.code} - ${prog.name}`;
      }
    }

    if (search) {
      whereClause.OR = [
        { user: { fullName: insensitiveContains(search) } },
        { kcseIndexNo: insensitiveContains(search) },
        { user: { email: insensitiveContains(search) } },
      ];
    }

    // Export all matching records across pages (capped safely at 1,000 rows)
    const applications = await prisma.application.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            phone: true,
          },
        },
        programme: {
          select: {
            code: true,
            name: true,
          },
        },
        admissionLetter: {
          select: {
            serialNumber: true,
          },
        },
      },
      orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
      take: 1000,
    });

    const rows: AdmissionsReportRow[] = applications.map((app) => {
      let eligible: boolean | null = null;
      if (app.eligibilityResult) {
        try {
          const parsed = JSON.parse(app.eligibilityResult);
          eligible = Boolean(parsed?.eligible);
        } catch {
          eligible = null;
        }
      }

      return {
        id: app.id,
        fullName: app.user.fullName,
        email: app.user.email,
        phone: app.user.phone,
        programmeCode: app.programme.code,
        programmeName: app.programme.name,
        kcseIndexNo: app.kcseIndexNo || '',
        kcseYear: app.kcseYear ?? null,
        kcseMeanGrade: app.kcseMeanGrade || '',
        eligible,
        paymentStatus: app.paymentStatus,
        paymentReference: app.paymentReference ?? null,
        status: app.status,
        submittedAt: app.submittedAt ? app.submittedAt.toISOString() : null,
        updatedAt: app.updatedAt.toISOString(),
        serialNumber: app.admissionLetter?.serialNumber ?? null,
        reviewNotes: app.reviewNotes ?? null,
      };
    });

    const now = new Date();
    const shortId = crypto.randomBytes(3).toString('hex').toUpperCase();
    const reportRef = `BTTC/REG/ADM/${now.getFullYear()}/${shortId}`;

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, '');
    const verificationUrl = baseUrl
      ? `${baseUrl}/admin?status=${encodeURIComponent(status)}`
      : undefined;

    const { buffer, digest } = await generateAdmissionsQueueReportPdf(rows, {
      reportRef,
      generatedAt: now,
      preparedByName: user.fullName,
      preparedByRole: user.role,
      filterStatusLabel: STATUS_LABELS[status] || status,
      filterProgrammeLabel,
      filterSearch: search,
      verificationUrl,
    });

    // Record audit entry for accountability
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'export_admissions_queue_pdf',
        entity: 'ApplicationReport',
        entityId: reportRef,
      },
    });

    const dateStamp = now.toISOString().slice(0, 10);
    const safeStatusSlug = status.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
    const fileName = `Borabu-TTC-Admissions-Queue-${safeStatusSlug}-${dateStamp}-${shortId}.pdf`;

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': String(buffer.byteLength),
        'X-Report-Ref': reportRef,
        'X-Report-Count': String(rows.length),
        'X-Report-Digest': digest.slice(0, 16).toUpperCase(),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Export admissions queue PDF error:', error);
    return NextResponse.json(
      { error: 'Failed to generate admissions queue PDF report.' },
      { status: 500 }
    );
  }
}

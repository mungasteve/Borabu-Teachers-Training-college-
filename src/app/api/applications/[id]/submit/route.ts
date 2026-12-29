/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkEligibility } from '@/lib/eligibility';
import { generateAdmissionLetterPdf, generateApplicationSummaryPdf } from '@/lib/pdf';

const REQUIRED_APPLICATION_FEE = 1000;
const DEFAULT_REPORTING_DATE = '2026-09-07';

function isUniqueConstraintError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  return (err as { code?: string }).code === 'P2002';
}

async function getNextSerialNumber(courseCode: string, year: number): Promise<string> {
  const prefix = `BORABU/${year}/${courseCode}/`;
  const existing = await prisma.admissionLetter.findMany({
    where: {
      serialNumber: { startsWith: prefix },
    },
    select: { serialNumber: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    const suffix = row.serialNumber.slice(prefix.length);
    const num = Number.parseInt(suffix, 10);
    if (Number.isFinite(num) && num > maxSeq) {
      maxSeq = num;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(5, '0')}`;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    const ipAddress = req.headers.get('x-forwarded-for') || '127.0.0.1';

    // Fetch application details with programme rules
    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        programme: true,
        secondaryProgramme: true,
        admissionLetter: true,
        documents: { select: { type: true, verified: true } },
      },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    if (application.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    if (application.status !== 'draft') {
      return NextResponse.json(
        { error: 'Application has already been submitted.' },
        { status: 400 }
      );
    }

    // Validate that the required application fee (KES 1,000) is paid and verified
    const paidAmount = Number(application.paymentAmount ?? 0);
    const hasCompletedRequiredFee =
      application.paymentStatus === 'paid' &&
      Number.isFinite(paidAmount) &&
      paidAmount >= REQUIRED_APPLICATION_FEE;

    if (!hasCompletedRequiredFee) {
      return NextResponse.json(
        {
          error:
            application.paymentStatus === 'paid'
              ? `The required application fee (KES ${REQUIRED_APPLICATION_FEE.toLocaleString()}) must be completed in full before automatic acceptance.`
              : `Application processing fee (KES ${REQUIRED_APPLICATION_FEE.toLocaleString()}) must be paid and verified before final submission.`,
        },
        { status: 400 }
      );
    }

    // Validate that all 4 required documents are uploaded and passed verification
    const requiredDocTypes = ['id_copy', 'kcse_cert', 'photo', 'birth_cert'];
    const missingDocs = requiredDocTypes.filter(
      (docType) => !application.documents.some((d) => d.type === docType)
    );
    if (missingDocs.length > 0) {
      return NextResponse.json(
        {
          error: `Please upload all required documents before submitting (missing: ${missingDocs
            .map((d) => d.replace('_', ' ').toUpperCase())
            .join(', ')}).`,
        },
        { status: 400 }
      );
    }
    const unverifiedDocs = requiredDocTypes.filter(
      (docType) => !application.documents.some((d) => d.type === docType && d.verified)
    );
    if (unverifiedDocs.length > 0) {
      return NextResponse.json(
        {
          error: `Please re-upload the following unverified documents so the scanner can verify them: ${unverifiedDocs
            .map((d) => d.replace('_', ' ').toUpperCase())
            .join(', ')}.`,
        },
        { status: 400 }
      );
    }

    // Validate that personal details and grades are complete
    let parsedGrades: Record<string, string> = {};
    try {
      parsedGrades = JSON.parse(application.subjectGrades || '{}');
    } catch {
      parsedGrades = {};
    }
    const hasSubjectGrades = Object.values(parsedGrades).some((g) => Boolean(g && String(g).trim()));
    if (!application.kcseMeanGrade || !application.kcseIndexNo || !hasSubjectGrades) {
      return NextResponse.json(
        { error: 'Academic results, KCSE index number, and subject grades must be complete before submitting.' },
        { status: 400 }
      );
    }

    let personal: Record<string, string> = {};
    try {
      personal = JSON.parse(application.personalDetails || '{}');
    } catch {
      personal = {};
    }
    if (!personal.dob || !personal.gender || !personal.idNumber || !personal.county) {
      return NextResponse.json(
        { error: 'Personal details must be complete before submitting.' },
        { status: 400 }
      );
    }

    // Run Eligibility Engine (recorded for transparency & registry review)
    const eligibility = checkEligibility(
      application.programme.minGradeRequirement,
      application.kcseMeanGrade,
      application.subjectGrades
    );

    const submittedTime = new Date();
    const currentYear = submittedTime.getFullYear();
    const courseCode = application.programme.code;

    // Generate application summary PDF (non-blocking fallback)
    let summaryPdfUrl: string | null = null;
    try {
      summaryPdfUrl = await generateApplicationSummaryPdf(id, {
        applicantName: user.fullName,
        email: user.email,
        phone: user.phone,
        dob: personal.dob,
        gender: personal.gender,
        idNumber: personal.idNumber,
        county: personal.county,
        guardianContact: personal.guardianContact || 'N/A',
        kcseIndexNo: application.kcseIndexNo,
        kcseYear: application.kcseYear,
        kcseMeanGrade: application.kcseMeanGrade,
        subjectGrades: parsedGrades,
        programmeName: application.programme.name,
        programmeCode: courseCode,
        secondaryProgrammeName: application.secondaryProgramme?.name,
        paymentReference: application.paymentReference || 'N/A',
        paymentStatus: application.paymentStatus,
        submittedAt: submittedTime,
      });
    } catch (pdfErr) {
      console.warn('Summary PDF generation warning:', pdfErr);
    }

    // Attribute auto-issued admission letter to an admissions officer/admin if present
    const staffApprover = await prisma.user.findFirst({
      where: {
        role: { in: ['admissions_officer', 'admin', 'super_admin'] },
      },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });
    const approverId = staffApprover?.id ?? user.id;

    let feesSummary: { semester: string; total: number }[] = [];
    try {
      const parsedFees = JSON.parse(application.programme.feesStructure || '[]');
      if (Array.isArray(parsedFees)) {
        feesSummary = parsedFees.slice(0, 2).map((fee: { semester?: string; total?: number; tuition?: number; boarding?: number; activity?: number }) => ({
          semester: String(fee.semester || 'Semester'),
          total: Number(fee.total ?? ((fee.tuition ?? 0) + (fee.boarding ?? 0) + (fee.activity ?? 0))),
        }));
      }
    } catch {
      feesSummary = [];
    }

    const reviewNotes = `Automatically accepted upon verified completion of the required application fee (KES ${paidAmount.toLocaleString()}, Ref: ${application.paymentReference || 'VERIFIED'}).${
      eligibility.eligible ? '' : ' Note: Admissions office may confirm academic documents on reporting.'
    }`;

    // Atomically mark application accepted & issue official admission letter (with P2002 retry for concurrent signups)
    let serialNumber = '';
    for (let attempt = 0; attempt < 3; attempt++) {
      serialNumber = await getNextSerialNumber(courseCode, currentYear);

      try {
        await generateAdmissionLetterPdf(serialNumber, {
          applicantName: user.fullName,
          email: user.email,
          phone: user.phone,
          kcseIndexNo: application.kcseIndexNo,
          kcseMeanGrade: application.kcseMeanGrade,
          programmeName: application.programme.name,
          programmeCode: courseCode,
          reportingDate: DEFAULT_REPORTING_DATE,
          feesSummary,
        });
      } catch (letterErr) {
        // The download route (/api/letters/download/[...serial]) regenerates PDFs on-the-fly if missing
        console.warn('Auto admission letter PDF pre-generation warning:', letterErr);
      }

      try {
        await prisma.$transaction(async (tx) => {
          await tx.application.update({
            where: { id },
            data: {
              status: 'letter_issued',
              eligibilityResult: JSON.stringify(eligibility),
              submittedAt: submittedTime,
              reviewedById: approverId,
              reviewedAt: submittedTime,
              reviewNotes,
              ...(summaryPdfUrl ? { summaryReceiptUrl: summaryPdfUrl } : {}),
            },
          });

          if (!application.admissionLetter) {
            await tx.admissionLetter.create({
              data: {
                applicationId: application.id,
                serialNumber,
                pdfUrl: `/api/letters/download/${serialNumber}`,
                reportingDate: DEFAULT_REPORTING_DATE,
                generatedById: approverId,
                issuedAt: submittedTime,
              },
            });
          } else {
            serialNumber = application.admissionLetter.serialNumber;
          }
        });
        break;
      } catch (txErr) {
        if (attempt < 2 && isUniqueConstraintError(txErr)) {
          continue;
        }
        throw txErr;
      }
    }

    const admissionLetterUrl = `/api/letters/download/${serialNumber}`;

    // Create Audit Logs & Notification safely
    try {
      await prisma.auditLog.createMany({
        data: [
          {
            actorId: user.id,
            action: 'submit_application',
            entity: 'Application',
            entityId: application.id,
            ipAddress,
          },
          {
            actorId: approverId,
            action: 'auto_approve_application',
            entity: 'Application',
            entityId: application.id,
            ipAddress,
          },
        ],
      });
    } catch (auditErr) {
      console.warn('Submit audit log warning:', auditErr);
    }

    try {
      await prisma.notification.create({
        data: {
          userId: user.id,
          channel: 'email',
          subject: `Admission Accepted - ${application.programme.code}`,
          message: `Dear ${user.fullName}, Congratulations! Because your required application fee of KES ${REQUIRED_APPLICATION_FEE.toLocaleString()} has been completed and verified, your application for ${application.programme.name} has been automatically accepted. Your admission letter serial number is ${serialNumber}. You can download your official PDF admission letter from your portal dashboard.`,
          status: 'sent',
        },
      });
    } catch (notifErr) {
      console.warn('Submit notification warning:', notifErr);
    }

    return NextResponse.json({
      message: `Application automatically accepted! Your official admission letter (${serialNumber}) is ready for download.`,
      status: 'letter_issued',
      autoAccepted: true,
      serialNumber,
      admissionLetterUrl,
      eligibilityResult: eligibility,
      summaryReceiptUrl: summaryPdfUrl,
    });
  } catch (error) {
    console.error('Submit application error:', error);
    return NextResponse.json(
      { error: 'Internal server error while submitting application.' },
      { status: 500 }
    );
  }
}

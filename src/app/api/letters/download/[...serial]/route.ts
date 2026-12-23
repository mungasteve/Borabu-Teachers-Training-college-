/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { generateAdmissionLetterPdf } from '@/lib/pdf';
import fs from 'fs';
import path from 'path';

const STAFF_ROLES = ['admissions_officer', 'admin', 'super_admin'];

export async function GET(
  req: Request,
  { params }: { params: Promise<{ serial: string[] }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return new Response('Authentication required to download admission letters.', { status: 401 });
    }

    const { serial } = await params;
    const serialNumber = serial.join('/').trim();
    if (!serialNumber || serialNumber.includes('..') || serialNumber.includes('\\') || !/^[A-Za-z0-9/_-]+$/.test(serialNumber)) {
      return new Response('Invalid admission letter serial number.', { status: 400 });
    }
    const serialSafe = serialNumber.replace(/[^A-Za-z0-9_-]/g, '_');

    // Find in database
    const letter = await prisma.admissionLetter.findFirst({
      where: {
        OR: [
          { serialNumber },
          { serialNumber: serialSafe },
        ],
      },
      include: {
        application: {
          include: {
            user: true,
            programme: true,
          },
        },
      },
    });

    if (!letter) {
      return new Response('Admission letter not found in registry database.', { status: 404 });
    }

    const isOwner = letter.application.userId === user.id;
    const isStaff = STAFF_ROLES.includes(user.role);
    if (!isOwner && !isStaff) {
      return new Response('Forbidden: you do not have permission to download this admission letter.', { status: 403 });
    }

    const lettersDir = path.resolve(process.cwd(), 'public', 'letters');
    const filePath = path.resolve(lettersDir, `${serialSafe}.pdf`);
    if (!filePath.startsWith(lettersDir + path.sep)) {
      return new Response('Invalid letter path.', { status: 400 });
    }

    // Auto-generate if missing
    if (!fs.existsSync(filePath)) {
      const feesStructure = JSON.parse(letter.application.programme.feesStructure || '[]');

      await generateAdmissionLetterPdf(letter.serialNumber, {
        applicantName: letter.application.user.fullName,
        email: letter.application.user.email,
        phone: letter.application.user.phone,
        kcseIndexNo: letter.application.kcseIndexNo,
        kcseMeanGrade: letter.application.kcseMeanGrade,
        programmeName: letter.application.programme.name,
        programmeCode: letter.application.programme.code,
        reportingDate: letter.reportingDate,
        feesSummary: feesStructure.map((fee: any) => ({
          semester: fee.semester,
          total: fee.total || fee.tuition + fee.boarding + fee.activity,
        })),
      });
    }

    if (!fs.existsSync(filePath)) {
      return new Response('Failed to generate admission letter file on-the-fly.', { status: 500 });
    }

    const fileBuffer = fs.readFileSync(filePath);
    return new Response(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${serialSafe}.pdf"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error: any) {
    console.error('Download letter error:', error);
    return new Response('Internal server error during document download.', { status: 500 });
  }
}

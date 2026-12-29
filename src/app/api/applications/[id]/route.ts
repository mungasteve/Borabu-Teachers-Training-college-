/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { sanitizeIndexNo, sanitizeObject, sanitizeString, validatePhoneNumber } from '@/lib/security';
import { validateKenyanIdNumber } from '@/lib/validation';

// GET: Fetch detailed application
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
        programme: true,
        secondaryProgramme: true,
        documents: true,
        admissionLetter: true,
      },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    // Auth check: Must be owner OR admissions staff
    const isOwner = application.userId === user.id;
    const isStaff = user.role === 'admissions_officer' || user.role === 'admin' || user.role === 'super_admin';

    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const formatted = {
      ...application,
      personalDetails: JSON.parse(application.personalDetails || '{}'),
      subjectGrades: JSON.parse(application.subjectGrades || '{}'),
      eligibilityResult: application.eligibilityResult ? JSON.parse(application.eligibilityResult) : null,
      programme: {
        ...application.programme,
        minGradeRequirement: JSON.parse(application.programme.minGradeRequirement),
        feesStructure: JSON.parse(application.programme.feesStructure),
      },
      secondaryProgramme: application.secondaryProgramme ? {
        ...application.secondaryProgramme,
        minGradeRequirement: JSON.parse(application.secondaryProgramme.minGradeRequirement),
        feesStructure: JSON.parse(application.secondaryProgramme.feesStructure),
      } : null,
    };

    return NextResponse.json({ application: formatted });
  } catch (error: any) {
    console.error('Fetch application detail error:', error);
    return NextResponse.json(
      { error: 'Internal server error while fetching application details.' },
      { status: 500 }
    );
  }
}

// PATCH: Update draft application details
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    // Check if application exists and belongs to the user
    const application = await prisma.application.findUnique({
      where: { id },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    if (application.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    // Only allow updating drafts
    if (application.status !== 'draft') {
      return NextResponse.json(
        { error: 'You can only edit applications in draft status.' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { personalDetails, kcseIndexNo, kcseYear, kcseMeanGrade, subjectGrades, secondaryProgrammeId } = body ?? {};

    const updateData: Record<string, unknown> = {};
    if (personalDetails && typeof personalDetails === 'object' && !Array.isArray(personalDetails)) {
      const cleaned = sanitizeObject(personalDetails) as Record<string, unknown>;
      if (typeof cleaned.guardianContact === 'string' && cleaned.guardianContact.trim() !== '') {
        const phoneCheck = validatePhoneNumber(cleaned.guardianContact, { label: 'Emergency contact phone' });
        if (!phoneCheck.valid) {
          return NextResponse.json({ error: phoneCheck.error || 'Invalid emergency contact phone number.' }, { status: 400 });
        }
        cleaned.guardianContact = phoneCheck.value;
      }
      if (typeof cleaned.idNumber === 'string' && cleaned.idNumber.trim() !== '') {
        const idCheck = validateKenyanIdNumber(cleaned.idNumber);
        if (!idCheck.valid) {
          return NextResponse.json({ error: idCheck.error || 'Invalid ID / Birth Certificate number.' }, { status: 400 });
        }
        cleaned.idNumber = idCheck.value;
      }
      if (JSON.stringify(cleaned).length <= 8000) {
        updateData.personalDetails = JSON.stringify(cleaned);
      }
    }
    if (kcseIndexNo !== undefined) updateData.kcseIndexNo = sanitizeIndexNo(kcseIndexNo);
    if (kcseYear !== undefined) {
      const yearNum = Number(kcseYear);
      if (Number.isInteger(yearNum) && yearNum >= 1989 && yearNum <= new Date().getFullYear() + 1) {
        updateData.kcseYear = yearNum;
      }
    }
    if (kcseMeanGrade !== undefined) {
      updateData.kcseMeanGrade = sanitizeString(kcseMeanGrade).slice(0, 10);
    }
    if (subjectGrades && typeof subjectGrades === 'object' && !Array.isArray(subjectGrades)) {
      const cleanedGrades = sanitizeObject(subjectGrades);
      if (JSON.stringify(cleanedGrades).length <= 4000) {
        updateData.subjectGrades = JSON.stringify(cleanedGrades);
      }
    }
    if (secondaryProgrammeId !== undefined) {
      if (secondaryProgrammeId === null || secondaryProgrammeId === '') {
        updateData.secondaryProgrammeId = null;
      } else if (typeof secondaryProgrammeId === 'string') {
        const exists = await prisma.programme.findUnique({ where: { id: secondaryProgrammeId }, select: { id: true } });
        if (exists) {
          updateData.secondaryProgrammeId = exists.id;
        }
      }
    }

    const updated = await prisma.application.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      message: 'Application draft updated successfully.',
      application: {
        ...updated,
        personalDetails: JSON.parse(updated.personalDetails || '{}'),
        subjectGrades: JSON.parse(updated.subjectGrades || '{}'),
      },
    });
  } catch (error: unknown) {
    console.error('Update application error:', error);
    return NextResponse.json(
      { error: 'Internal server error while updating application.' },
      { status: 500 }
    );
  }
}

// DELETE: Allow applicant to discard an unpaid draft application
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'applicant') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    const application = await prisma.application.findUnique({
      where: { id },
      include: { documents: { select: { fileUrl: true } } },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    if (application.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    if (application.status !== 'draft') {
      return NextResponse.json(
        { error: 'Only draft applications can be discarded. Submitted applications are locked.' },
        { status: 400 }
      );
    }

    if (application.paymentStatus === 'paid') {
      return NextResponse.json(
        { error: 'Paid draft applications cannot be discarded. Please contact Admissions via Support Tickets.' },
        { status: 400 }
      );
    }

    // Safely remove any local uploaded files strictly inside public/uploads
    const fs = await import('fs');
    const path = await import('path');
    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
    const localUrls = [
      ...application.documents.map((d) => d.fileUrl),
      ...(application.paymentSlipUrl ? [application.paymentSlipUrl] : []),
    ];
    for (const fileUrl of localUrls) {
      if (fileUrl.startsWith('/uploads/')) {
        try {
          const resolved = path.resolve(process.cwd(), 'public', fileUrl.replace(/^\/+/, ''));
          if (resolved.startsWith(uploadsDir + path.sep) && fs.existsSync(resolved)) {
            fs.unlinkSync(resolved);
          }
        } catch (err) {
          console.warn('Draft cleanup file warning:', err);
        }
      }
    }

    await prisma.application.delete({ where: { id } });

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'delete_draft_application',
          entity: 'Application',
          entityId: id,
        },
      });
    } catch (auditErr) {
      console.warn('Delete draft audit warning:', auditErr);
    }

    return NextResponse.json({ message: 'Draft application discarded successfully.' });
  } catch (error: unknown) {
    console.error('Delete draft application error:', error);
    return NextResponse.json(
      { error: 'Internal server error while discarding draft.' },
      { status: 500 }
    );
  }
}

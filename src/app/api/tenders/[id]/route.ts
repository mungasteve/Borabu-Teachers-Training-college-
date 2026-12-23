/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { sanitizeString } from '@/lib/security';
import {
  deleteTender,
  getTenderById,
  isValidDocumentUrl,
  TenderStatus,
  updateTender,
} from '@/lib/tenders';

const ALLOWED_STATUSES: TenderStatus[] = ['open', 'closed', 'awarded', 'cancelled'];
const ADMIN_ROLES = ['admissions_officer', 'admin', 'super_admin'];

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const tender = await getTenderById(id);
    if (!tender) {
      return NextResponse.json({ error: 'Tender not found.' }, { status: 404 });
    }
    return NextResponse.json({ tender });
  } catch (error) {
    console.error('Get tender error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve tender details.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();

    if (body.documentUrl !== undefined && !isValidDocumentUrl(String(body.documentUrl))) {
      return NextResponse.json(
        { error: 'Document link must be a valid http(s) URL or local path starting with /.' },
        { status: 400 }
      );
    }

    const clean = (val: unknown, max: number) =>
      sanitizeString(String(val ?? '')).slice(0, max).trim();

    const payload: Parameters<typeof updateTender>[1] = {};
    if (body.referenceNo !== undefined) payload.referenceNo = clean(body.referenceNo, 80);
    if (body.title !== undefined) payload.title = clean(body.title, 220);
    if (body.category !== undefined) payload.category = clean(body.category, 80);
    if (body.status !== undefined) {
      const s = String(body.status).toLowerCase() as TenderStatus;
      if (ALLOWED_STATUSES.includes(s)) payload.status = s;
    }
    if (body.summary !== undefined) payload.summary = clean(body.summary, 2000);
    if (body.requirements !== undefined) payload.requirements = clean(body.requirements, 4000);
    if (body.eligibility !== undefined) payload.eligibility = clean(body.eligibility, 200);
    if (body.tenderFee !== undefined) payload.tenderFee = clean(body.tenderFee, 120);
    if (body.closingDate !== undefined) payload.closingDate = clean(body.closingDate, 40);
    if (body.openingVenue !== undefined) payload.openingVenue = clean(body.openingVenue, 240);
    if (body.submissionInstructions !== undefined)
      payload.submissionInstructions = clean(body.submissionInstructions, 1500);
    if (body.documentUrl !== undefined) payload.documentUrl = String(body.documentUrl).trim();
    if (body.contactPerson !== undefined) payload.contactPerson = clean(body.contactPerson, 120);
    if (body.contactEmail !== undefined) payload.contactEmail = clean(body.contactEmail, 120);
    if (body.contactPhone !== undefined) payload.contactPhone = clean(body.contactPhone, 60);

    const updated = await updateTender(id, payload);
    if (!updated) {
      return NextResponse.json({ error: 'Tender not found.' }, { status: 404 });
    }

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'update_tender',
          entity: 'Tender',
          entityId: updated.id,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json({ tender: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE constraint')) {
      return NextResponse.json(
        { error: 'A tender with this Tender Number already exists.' },
        { status: 409 }
      );
    }
    console.error('Update tender error:', error);
    return NextResponse.json({ error: 'Failed to update tender.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { id } = await context.params;
    const deleted = await deleteTender(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Tender not found.' }, { status: 404 });
    }

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'delete_tender',
          entity: 'Tender',
          entityId: id,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete tender error:', error);
    return NextResponse.json({ error: 'Failed to delete tender.' }, { status: 500 });
  }
}

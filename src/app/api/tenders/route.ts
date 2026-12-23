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
  createTender,
  DEFAULT_OPENING_VENUE,
  DEFAULT_SUBMISSION_INSTRUCTIONS,
  isValidDocumentUrl,
  listTenders,
  TenderStatus,
} from '@/lib/tenders';

const ALLOWED_STATUSES: TenderStatus[] = ['open', 'closed', 'awarded', 'cancelled'];
const ADMIN_ROLES = ['admissions_officer', 'admin', 'super_admin'];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'all';
    const category = searchParams.get('category') || 'all';
    const search = searchParams.get('q') || '';

    const tenders = await listTenders({ status, category, search });
    return NextResponse.json({ tenders });
  } catch (error) {
    console.error('Fetch tenders error:', error);
    return NextResponse.json(
      { error: 'Unable to load tender notices at this time.' },
      { status: 500 }
    );
  }
}

function cleanField(val: unknown, max: number): string {
  return sanitizeString(String(val ?? '')).slice(0, max).trim();
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return NextResponse.json(
        { error: 'Unauthorized. Authorized college procurement/admin access required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const referenceNo = cleanField(body.referenceNo, 80);
    const title = cleanField(body.title, 220);
    const category = cleanField(body.category || 'Goods & Supplies', 80);
    const rawStatus = String(body.status || 'open').toLowerCase() as TenderStatus;
    const status: TenderStatus = ALLOWED_STATUSES.includes(rawStatus) ? rawStatus : 'open';
    const summary = cleanField(body.summary, 2000);
    const requirements = cleanField(body.requirements, 4000);
    const eligibility = cleanField(body.eligibility || 'Open to All Qualified Bidders', 200);
    const tenderFee = cleanField(body.tenderFee || 'Free Download / KES 1,000 Hard Copy', 120);
    const closingDate = cleanField(body.closingDate, 40);
    const openingVenue = cleanField(body.openingVenue || DEFAULT_OPENING_VENUE, 240);
    const submissionInstructions = cleanField(
      body.submissionInstructions || DEFAULT_SUBMISSION_INSTRUCTIONS,
      1500
    );
    const documentUrl = String(body.documentUrl || '').trim();
    const contactPerson = cleanField(body.contactPerson || 'Procurement Office', 120);
    const contactEmail = cleanField(body.contactEmail || 'info@borabuttc.ac.ke', 120);
    const contactPhone = cleanField(body.contactPhone || '0746 211 764', 60);

    if (!referenceNo || !title || !summary || !closingDate) {
      return NextResponse.json(
        { error: 'Tender Number, Title, Summary, and Closing Date are required.' },
        { status: 400 }
      );
    }

    if (!isValidDocumentUrl(documentUrl)) {
      return NextResponse.json(
        { error: 'Document link must be a valid http(s) URL or local path starting with /.' },
        { status: 400 }
      );
    }

    const tender = await createTender({
      referenceNo,
      title,
      category,
      status,
      summary,
      requirements,
      eligibility,
      tenderFee,
      closingDate,
      openingVenue,
      submissionInstructions,
      documentUrl,
      contactPerson,
      contactEmail,
      contactPhone,
      createdById: user.id,
    });

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'create_tender',
          entity: 'Tender',
          entityId: tender.id,
        },
      });
    } catch {
      // Do not fail tender creation if audit log write is unavailable
    }

    return NextResponse.json({ tender }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE constraint')) {
      return NextResponse.json(
        { error: 'A tender with this Tender Number already exists.' },
        { status: 409 }
      );
    }
    console.error('Create tender error:', error);
    return NextResponse.json(
      { error: 'Failed to publish tender notice.' },
      { status: 500 }
    );
  }
}

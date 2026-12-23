import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return new Response('Unauthorized.', { status: 401 });
    }

    const { id } = await params;

    const application = await prisma.application.findUnique({
      where: { id },
      include: { programme: true },
    });

    if (!application) {
      return new Response('Application not found.', { status: 404 });
    }

    // Check authorization: must belong to user, or be authorized staff
    const staffRoles = ['admissions_officer', 'admin', 'super_admin'];
    const isOwner = application.userId === user.id;
    const isStaff = staffRoles.includes(user.role);
    if (!isOwner && !isStaff) {
      return new Response('Forbidden.', { status: 403 });
    }

    if (application.paymentStatus !== 'paid' || !application.paymentReceiptUrl) {
      return new Response('No verified payment receipt exists for this application.', { status: 400 });
    }

    // Confine resolved receipt path strictly inside public/receipts
    const receiptsDir = path.resolve(process.cwd(), 'public', 'receipts');
    const relativeCandidate = application.paymentReceiptUrl.replace(/^\/+/, '');
    const receiptPath = path.resolve(process.cwd(), 'public', relativeCandidate);
    if (!receiptPath.startsWith(receiptsDir + path.sep) || !fs.existsSync(receiptPath)) {
      return new Response('Receipt file could not be found on the server.', { status: 404 });
    }

    const fileBuffer = fs.readFileSync(receiptPath);
    const fileName = path.basename(receiptPath).replace(/[^a-zA-Z0-9._-]/g, '_');

    return new Response(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error: any) {
    console.error('Download receipt error:', error);
    return new Response('Internal server error during receipt download.', { status: 500 });
  }
}

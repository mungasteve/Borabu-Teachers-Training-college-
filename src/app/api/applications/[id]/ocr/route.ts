/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { DocumentScannerError, extractKcseDetailsFromDocument } from '@/lib/documentScanner';

function loadStoredDocument(fileUrl: string, fileName: string): { buffer: Buffer; mimeType: string } | null {
  if (fileUrl.startsWith('data:')) {
    const match = fileUrl.match(/^data:(application\/pdf|image\/jpeg|image\/png);base64,(.+)$/);
    if (!match) return null;
    return {
      mimeType: match[1],
      buffer: Buffer.from(match[2], 'base64'),
    };
  }

  if (fileUrl.startsWith('/uploads/')) {
    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
    const resolved = path.resolve(process.cwd(), 'public', fileUrl.replace(/^\/+/, ''));
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      return null;
    }
    const ext = path.extname(resolved || fileName).toLowerCase();
    const mimeType =
      ext === '.pdf' ? 'application/pdf' : ext === '.png' ? 'image/png' : 'image/jpeg';
    return {
      mimeType,
      buffer: fs.readFileSync(resolved),
    };
  }

  return null;
}

export async function POST(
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
      include: { documents: true },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    if (application.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const kcseDoc = application.documents.find((d) => d.type === 'kcse_cert');
    if (!kcseDoc) {
      return NextResponse.json(
        { error: 'Please upload your KCSE Certificate or Result Slip first before scanning.' },
        { status: 400 }
      );
    }

    const loaded = loadStoredDocument(kcseDoc.fileUrl, kcseDoc.fileName);
    if (!loaded) {
      return NextResponse.json(
        { error: 'Could not read the uploaded KCSE file. Please re-upload your result slip.' },
        { status: 400 }
      );
    }

    const extracted = await extractKcseDetailsFromDocument(loaded.buffer, loaded.mimeType);

    return NextResponse.json({
      success: true,
      message: extracted.summary,
      kcseIndexNo: extracted.kcseIndexNo,
      kcseYear: extracted.kcseYear,
      kcseMeanGrade: extracted.kcseMeanGrade,
      subjectGrades: extracted.subjectGrades,
      candidateName: extracted.candidateName,
    });
  } catch (error: unknown) {
    if (error instanceof DocumentScannerError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('OCR Route error:', error);
    return NextResponse.json(
      { error: 'Internal server error during KCSE document scan.' },
      { status: 500 }
    );
  }
}

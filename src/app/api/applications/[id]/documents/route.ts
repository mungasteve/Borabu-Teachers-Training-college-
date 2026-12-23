/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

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

    // Check if application exists and belongs to user
    const application = await prisma.application.findUnique({
      where: { id },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    if (application.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    if (application.status !== 'draft') {
      return NextResponse.json(
        { error: 'You can only upload documents for drafts.' },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const type = formData.get('type') as string | null;

    if (!file || !type) {
      return NextResponse.json(
        { error: 'File and document type (' + type + ') are required.' },
        { status: 400 }
      );
    }

    const allowedTypes = ['id_copy', 'kcse_cert', 'photo', 'birth_cert'];
    if (!allowedTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid document type. Allowed: ' + allowedTypes.join(', ') },
        { status: 400 }
      );
    }

    // Size limit: 5MB
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds the 5MB limit.' },
        { status: 400 }
      );
    }

    // Extension verification & fixed safe MIME mapping
    const fileExtension = path.extname(file.name).toLowerCase();
    const mimeByExtension: Record<string, string> = {
      '.pdf': 'application/pdf',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
    };
    const safeMimeType = mimeByExtension[fileExtension];
    if (!safeMimeType) {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF, JPG, JPEG, and PNG are allowed.' },
        { status: 400 }
      );
    }

    // Read file buffer and verify file signature (magic bytes)
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const isPdf = buffer.length >= 4 && buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
    const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;

    const validSignature =
      (fileExtension === '.pdf' && isPdf) ||
      ((fileExtension === '.jpg' || fileExtension === '.jpeg') && isJpeg) ||
      (fileExtension === '.png' && isPng);

    if (!validSignature) {
      return NextResponse.json(
        { error: 'Uploaded file content does not match the declared file format.' },
        { status: 400 }
      );
    }

    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeOriginalName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');

    let fileUrl: string;
    try {
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const uniqueFileName = `${safeId}_${type}_${Date.now()}${fileExtension}`;
      const filePath = path.resolve(uploadsDir, uniqueFileName);
      if (!filePath.startsWith(uploadsDir + path.sep)) {
        return NextResponse.json({ error: 'Invalid upload destination path.' }, { status: 400 });
      }
      fs.writeFileSync(filePath, buffer);
      fileUrl = `/uploads/${uniqueFileName}`;
    } catch {
      // Fallback for read-only serverless platforms (e.g. Vercel Lambda)
      fileUrl = `data:${safeMimeType};base64,${buffer.toString('base64')}`;
    }

    // Upsert document record (replace existing of same type if any)
    const existingDoc = await prisma.document.findFirst({
      where: { applicationId: id, type },
    });

    let document;
    if (existingDoc) {
      // Delete old file strictly inside public/uploads
      if (existingDoc.fileUrl.startsWith('/uploads/')) {
        try {
          const oldPath = path.resolve(process.cwd(), 'public', existingDoc.fileUrl.replace(/^\/+/, ''));
          if (oldPath.startsWith(uploadsDir + path.sep) && fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        } catch (err) {
          console.warn('Failed to delete old file:', err);
        }
      }

      document = await prisma.document.update({
        where: { id: existingDoc.id },
        data: {
          fileName: safeOriginalName,
          fileUrl: fileUrl,
          verified: false,
          uploadedAt: new Date(),
        },
      });
    } else {
      document = await prisma.document.create({
        data: {
          applicationId: id,
          type,
          fileName: file.name,
          fileUrl,
          verified: false,
        },
      });
    }

    return NextResponse.json({
      message: 'Document uploaded successfully.',
      document,
    });
  } catch (error: any) {
    console.error('Document upload error:', error);
    return NextResponse.json(
      { error: 'Internal server error during document upload.' },
      { status: 500 }
    );
  }
}

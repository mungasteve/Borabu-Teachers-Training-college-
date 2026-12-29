/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { generatePaymentReceiptPdf } from '@/lib/pdf';
import { dispatchNotification } from '@/lib/notifications';
import { DocumentScannerError, scanUploadedDocument } from '@/lib/documentScanner';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'applicant') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const formData = await req.formData();
    const applicationId = formData.get('applicationId') as string | null;
    const paymentMethod = formData.get('paymentMethod') as string | null;
    const paymentReference = formData.get('paymentReference') as string | null;
    const file = formData.get('file') as File | null;

    if (!applicationId || !paymentMethod) {
      return NextResponse.json(
        { error: 'Application ID and payment method are required.' },
        { status: 400 }
      );
    }

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { programme: true },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    if (application.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    if (application.status !== 'draft') {
      return NextResponse.json(
        { error: 'Payments are only allowed for draft applications.' },
        { status: 400 }
      );
    }

    const transactionCode = paymentReference?.trim().toUpperCase() || '';
    if (!transactionCode) {
      return NextResponse.json(
        { error: 'Payment transaction reference code is required.' },
        { status: 400 }
      );
    }

    // Prevent reusing a transaction reference across different applications
    const duplicatePayment = await prisma.application.findFirst({
      where: {
        paymentReference: transactionCode,
        paymentStatus: 'paid',
        id: { not: applicationId },
      },
      select: { id: true },
    });
    if (duplicatePayment) {
      return NextResponse.json(
        { error: 'This payment reference code has already been used on another application.' },
        { status: 400 }
      );
    }

    let fileUrl = null;
    let slipScanSummary = '';

    if (paymentMethod === 'mpesa') {
      // Safaricom M-Pesa confirmation codes are 10 uppercase alphanumeric characters starting with a letter
      if (!/^[A-Z][A-Z0-9]{9}$/.test(transactionCode)) {
        return NextResponse.json(
          { error: 'Invalid M-Pesa code format. Must be 10 characters starting with a letter (e.g. QRC1234567).' },
          { status: 400 }
        );
      }
    } else if (paymentMethod === 'bank') {
      if (!file) {
        return NextResponse.json(
          { error: 'A copy of the bank deposit slip must be uploaded.' },
          { status: 400 }
        );
      }

      // Validate bank slip file size and extensions
      const MAX_SIZE = 5 * 1024 * 1024;
      if (file.size === 0) {
        return NextResponse.json({ error: 'Uploaded deposit slip is empty.' }, { status: 400 });
      }
      if (file.size > MAX_SIZE) {
        return NextResponse.json({ error: 'Deposit slip exceeds 5MB limit.' }, { status: 400 });
      }

      const fileExtension = path.extname(file.name).toLowerCase();
      const mimeByExtension: Record<string, string> = {
        '.pdf': 'application/pdf',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
      };
      const safeMimeType = mimeByExtension[fileExtension];
      if (!safeMimeType) {
        return NextResponse.json({ error: 'Allowed deposit slip formats: PDF, JPG, PNG' }, { status: 400 });
      }

      // Save slip with magic-byte validation and content scan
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
        return NextResponse.json({ error: 'Deposit slip content does not match the declared file format.' }, { status: 400 });
      }

      // Scan bank slip content BEFORE accepting payment
      const scan = await scanUploadedDocument(buffer, safeMimeType, 'bank_slip', {
        applicantName: user.fullName,
        expectedBankReference: transactionCode,
        expectedAmount: 1000,
      });

      if (!scan.valid) {
        return NextResponse.json(
          {
            error: scan.reason,
            rejected: true,
            scan,
          },
          { status: 400 }
        );
      }
      slipScanSummary = scan.detectedDocumentType;

      const safeAppId = applicationId.replace(/[^a-zA-Z0-9_-]/g, '');
      const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
      try {
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }
        const uniqueFileName = `${safeAppId}_slip_${Date.now()}${fileExtension}`;
        const filePath = path.resolve(uploadsDir, uniqueFileName);
        if (!filePath.startsWith(uploadsDir + path.sep)) {
          return NextResponse.json({ error: 'Invalid upload destination path.' }, { status: 400 });
        }
        fs.writeFileSync(filePath, buffer);
        fileUrl = `/uploads/${uniqueFileName}`;
      } catch {
        fileUrl = `data:${safeMimeType};base64,${buffer.toString('base64')}`;
      }
    } else {
      return NextResponse.json({ error: 'Invalid payment method.' }, { status: 400 });
    }

    const receiptNumber = 'REC-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const receiptUrl = await generatePaymentReceiptPdf(receiptNumber, {
      applicantName: user.fullName,
      email: user.email,
      phone: user.phone,
      programmeName: application.programme.name,
      paymentMethod: paymentMethod,
      paymentReference: transactionCode,
      amount: 1000.0,
      date: new Date(),
    });

    const updatedApplication = await prisma.application.update({
      where: { id: applicationId },
      data: {
        paymentStatus: 'paid',
        paymentMethod: paymentMethod,
        paymentReference: transactionCode,
        paymentAmount: 1000.0,
        paymentVerifiedAt: new Date(),
        paymentSlipUrl: fileUrl,
        paymentReceiptUrl: receiptUrl,
      },
    });

    // Log Audit
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'manual_payment_submitted',
        entity: 'Application',
        entityId: applicationId,
      },
    });

    // Send notifications
    await dispatchNotification({
      userId: user.id,
      channel: 'both',
      subject: 'Manual Payment Verified - Borabu TTC',
      message: `Dear ${user.fullName}, Your manual payment of KES 1,000 for ${application.programme.name} has been verified successfully. Reference: ${transactionCode}. Download receipt on your dashboard.`,
    });

    return NextResponse.json({
      success: true,
      message: slipScanSummary
        ? `Deposit slip verified (${slipScanSummary}) and payment recorded.`
        : 'Payment reference validated and recorded.',
      receiptUrl,
      application: updatedApplication,
    });
  } catch (error: unknown) {
    if (error instanceof DocumentScannerError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Manual payment route error:', error);
    return NextResponse.json(
      { error: 'Internal server error while verifying payment.' },
      { status: 500 }
    );
  }
}

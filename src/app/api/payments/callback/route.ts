import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { generatePaymentReceiptPdf } from '@/lib/pdf';
import { dispatchNotification } from '@/lib/notifications';

const REQUIRED_AMOUNT = 1000;

interface DarajaItem {
  Name?: string;
  Value?: string | number;
}

interface DarajaStkCallback {
  MerchantRequestID?: string;
  CheckoutRequestID?: string;
  ResultCode?: number | string;
  ResultDesc?: string;
  CallbackMetadata?: {
    Item?: DarajaItem[];
  };
}

function verifyCallbackToken(req: Request): boolean {
  const secret = process.env.MPESA_CALLBACK_SECRET?.trim();
  if (!secret) return true; // Optional webhook token; skip when not configured

  const url = new URL(req.url);
  const provided = url.searchParams.get('token')?.trim() || '';
  if (!provided) return false;

  const a = Buffer.from(secret);
  const b = Buffer.from(provided);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  try {
    if (!verifyCallbackToken(req)) {
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Unauthorized callback' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const stkCallback: DarajaStkCallback | undefined = body?.Body?.stkCallback;

    if (!stkCallback?.CheckoutRequestID) {
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid callback payload' }, { status: 400 });
    }

    const checkoutRequestId = String(stkCallback.CheckoutRequestID).trim();
    const resultCode = String(stkCallback.ResultCode ?? '');
    const resultDesc = String(stkCallback.ResultDesc ?? 'Transaction update received');

    const application = await prisma.application.findFirst({
      where: { paymentReference: checkoutRequestId },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        programme: { select: { name: true } },
      },
    });

    if (!application) {
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted (no matching pending record)' });
    }

    // Ignore duplicate callbacks for already-paid applications
    if (application.paymentStatus === 'paid') {
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    if (resultCode !== '0') {
      try {
        await prisma.auditLog.create({
          data: {
            actorId: application.userId,
            action: 'mpesa_stk_payment_failed',
            entity: 'Application',
            entityId: application.id,
          },
        });
      } catch (auditErr) {
        console.warn('Callback audit warning:', auditErr);
      }
      return NextResponse.json({ ResultCode: 0, ResultDesc: `Acknowledged: ${resultDesc}` });
    }

    const items = Array.isArray(stkCallback.CallbackMetadata?.Item)
      ? stkCallback.CallbackMetadata!.Item!
      : [];

    const findItem = (name: string) => items.find((i) => i.Name === name)?.Value;
    const paidAmount = Number(findItem('Amount') ?? 0);
    const receiptCode = String(findItem('MpesaReceiptNumber') ?? '').trim().toUpperCase();

    if (!Number.isFinite(paidAmount) || paidAmount < REQUIRED_AMOUNT || !receiptCode) {
      try {
        await prisma.auditLog.create({
          data: {
            actorId: application.userId,
            action: 'mpesa_stk_payment_invalid_amount',
            entity: 'Application',
            entityId: application.id,
          },
        });
      } catch (auditErr) {
        console.warn('Callback audit warning:', auditErr);
      }
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted (insufficient amount or missing receipt)' });
    }

    const receiptNumber = 'REC-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const receiptUrl = await generatePaymentReceiptPdf(receiptNumber, {
      applicantName: application.user.fullName,
      email: application.user.email,
      phone: application.user.phone || '0700000000',
      programmeName: application.programme.name,
      paymentMethod: 'mpesa',
      paymentReference: receiptCode,
      amount: paidAmount,
      date: new Date(),
    });

    await prisma.application.update({
      where: { id: application.id },
      data: {
        paymentStatus: 'paid',
        paymentAmount: paidAmount,
        paymentReference: receiptCode,
        paymentVerifiedAt: new Date(),
        paymentReceiptUrl: receiptUrl,
      },
    });

    try {
      await prisma.auditLog.create({
        data: {
          actorId: application.userId,
          action: 'mpesa_stk_payment_success',
          entity: 'Application',
          entityId: application.id,
        },
      });
    } catch (auditErr) {
      console.warn('Callback audit warning:', auditErr);
    }

    try {
      await dispatchNotification({
        userId: application.userId,
        channel: 'both',
        subject: 'M-Pesa Payment Confirmed - Borabu TTC',
        message: `Dear ${application.user.fullName}, Your M-Pesa payment of KES ${paidAmount.toLocaleString()} for ${application.programme.name} has been confirmed. Transaction Code: ${receiptCode}.`,
      });
    } catch (notifErr) {
      console.warn('Callback notification warning:', notifErr);
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err) {
    console.error('M-Pesa callback error:', err);
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Internal callback error' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { generateClearanceFormPdf } from '@/lib/clearancePdf';
import { sanitizeString } from '@/lib/security';

export const runtime = 'nodejs';

function cleanParam(value: string | null, maxLen: number): string {
  if (!value) return '';
  return sanitizeString(value).slice(0, maxLen).trim();
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const fullName = cleanParam(searchParams.get('fullName'), 100);
    const admissionNo = cleanParam(searchParams.get('admissionNo'), 60);
    const idNumber = cleanParam(searchParams.get('idNumber'), 40);
    const phone = cleanParam(searchParams.get('phone'), 40);
    const programme =
      cleanParam(searchParams.get('programme'), 120) ||
      'DPTE (Diploma in Primary Teacher Education)';
    const yearOfStudy = cleanParam(searchParams.get('yearOfStudy'), 40) || 'Year 3';
    const reason = cleanParam(searchParams.get('reason'), 80) || 'Completion / Graduation';
    const rawDate = cleanParam(searchParams.get('clearanceDate'), 20);
    const clearanceDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().split('T')[0];

    const pdfBuffer = generateClearanceFormPdf({
      fullName,
      admissionNo,
      idNumber,
      phone,
      programme,
      yearOfStudy,
      reason,
      clearanceDate,
    });

    const safeAdm = (admissionNo || 'blank').replace(/[^a-zA-Z0-9_-]/g, '') || 'blank';
    const fileName = `Borabu-TTC-Student-Clearance-Form-${safeAdm}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Clearance PDF generation error:', error);
    return NextResponse.json(
      { error: 'Unable to generate clearance form PDF. Please try again.' },
      { status: 500 }
    );
  }
}

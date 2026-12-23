import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { COLLEGE_INFO } from './collegeInfo';

let cachedBadgeDataUri: string | null | undefined;
function getCollegeBadgeDataUri(): string | null {
  if (cachedBadgeDataUri !== undefined) return cachedBadgeDataUri;
  try {
    const badgePath = path.join(process.cwd(), 'public', 'images', 'bttc-badge.png');
    if (fs.existsSync(badgePath)) {
      cachedBadgeDataUri = `data:image/png;base64,${fs.readFileSync(badgePath).toString('base64')}`;
      return cachedBadgeDataUri;
    }
  } catch {
    // Fallback cleanly to vector crest
  }
  cachedBadgeDataUri = null;
  return null;
}

export interface AdmissionsReportRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  programmeCode: string;
  programmeName: string;
  kcseIndexNo: string;
  kcseYear: number | null;
  kcseMeanGrade: string;
  eligible: boolean | null;
  paymentStatus: string;
  paymentReference: string | null;
  status: string;
  submittedAt: string | null;
  updatedAt: string;
  serialNumber: string | null;
  reviewNotes: string | null;
}

export interface AdmissionsReportMeta {
  reportRef: string;
  generatedAt: Date;
  preparedByName: string;
  preparedByRole: string;
  filterStatusLabel: string;
  filterProgrammeLabel: string;
  filterSearch: string;
  verificationUrl?: string;
}

const PAGE_W = 297; // A4 Landscape width (mm)
const PAGE_H = 210; // A4 Landscape height (mm)
const MARGIN_X = 14;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 269mm

// Official BTTC Institutional Palette
const COLORS = {
  navy: [20, 36, 57] as const,        // #142439
  blue: [25, 63, 107] as const,       // #193f6b
  gold: [181, 121, 43] as const,      // #b5792b
  goldDark: [146, 91, 22] as const,   // #925b16
  goldSoft: [254, 248, 236] as const, // #fef8ec
  surface: [244, 247, 250] as const,  // #f4f7fa
  zebra: [249, 251, 253] as const,    // #f9fbfd
  white: [255, 255, 255] as const,
  border: [212, 221, 232] as const,   // #d4dde8
  borderDark: [176, 189, 206] as const,
  ink: [16, 29, 45] as const,         // #101d2d
  text: [44, 54, 68] as const,        // #2c3644
  muted: [90, 104, 124] as const,     // #5a687c
  green: [22, 101, 52] as const,      // #166534
  greenBg: [232, 247, 238] as const,  // #e8f7ee
  red: [153, 27, 27] as const,        // #991b1b
  redBg: [254, 238, 238] as const,    // #feeeee
  slateBg: [241, 245, 249] as const,  // #f1f5f9
  slateText: [71, 85, 105] as const,  // #475569
};

/**
 * Strips non-printable/unsupported glyphs so standard PDF built-in fonts render cleanly
 * without garbled boxes or encoding mismatches.
 */
function safeText(input: unknown, maxLen = 120): string {
  if (input === null || input === undefined) return '';
  const cleaned = String(input)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, Math.max(0, maxLen - 3)).trimEnd() + '...';
}

function formatDate(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(d: Date): string {
  return d.toLocaleString('en-KE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRoleLabel(role: string): string {
  const map: Record<string, string> = {
    super_admin: 'Super Administrator',
    admin: 'College Administrator',
    admissions_officer: 'Admissions Officer',
  };
  return map[role] || 'Registry Staff';
}

function getStatusDisplay(status: string): {
  label: string;
  text: readonly [number, number, number];
  bg: readonly [number, number, number];
} {
  switch (status) {
    case 'letter_issued':
      return { label: 'Admitted', text: COLORS.green, bg: COLORS.greenBg };
    case 'submitted':
      return { label: 'Submitted (Review)', text: COLORS.goldDark, bg: COLORS.goldSoft };
    case 'rejected':
      return { label: 'Rejected', text: COLORS.red, bg: COLORS.redBg };
    case 'eligibility_failed':
      return { label: 'Ineligible', text: COLORS.red, bg: COLORS.redBg };
    case 'draft':
    default:
      return { label: status === 'draft' ? 'Draft' : safeText(status, 20), text: COLORS.slateText, bg: COLORS.slateBg };
  }
}

function getPaymentDisplay(status: string): {
  label: string;
  text: readonly [number, number, number];
} {
  switch (status) {
    case 'paid':
      return { label: 'PAID', text: COLORS.green };
    case 'pending':
      return { label: 'PENDING', text: COLORS.goldDark };
    default:
      return { label: 'UNPAID', text: COLORS.slateText };
  }
}

/**
 * Draws a crisp, vector-grade Borabu TTC academic crest shield that remains
 * razor-sharp at any magnification or print DPI.
 */
function drawCollegeCrest(doc: jsPDF, cx: number, cy: number, size: number) {
  const s = size / 24;
  // Outer navy shield
  doc.setFillColor(...COLORS.navy);
  doc.setDrawColor(...COLORS.gold);
  doc.setLineWidth(0.7);

  // Shield outline using clean rounded top + tapered bottom polygon
  const left = cx - 10 * s;
  const right = cx + 10 * s;
  const top = cy - 11.5 * s;
  const midY = cy + 1.5 * s;
  const bot = cy + 11.8 * s;

  doc.lines(
    [
      [20 * s, 0],
      [0, 13 * s],
      [-10 * s, 10.3 * s],
      [-10 * s, -10.3 * s],
      [0, -13 * s],
    ],
    left,
    top,
    [1, 1],
    'FD',
    true
  );

  // Inner gold hairline shield border
  doc.setDrawColor(...COLORS.gold);
  doc.setLineWidth(0.32);
  doc.lines(
    [
      [17.4 * s, 0],
      [0, 11.4 * s],
      [-8.7 * s, 8.9 * s],
      [-8.7 * s, -8.9 * s],
      [0, -11.4 * s],
    ],
    cx - 8.7 * s,
    top + 1.3 * s,
    [1, 1],
    'S',
    true
  );

  // Top gold accent ribbon bar inside crest
  doc.setFillColor(...COLORS.gold);
  doc.rect(cx - 8.3 * s, top + 1.8 * s, 16.6 * s, 3.8 * s, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(4.5, 4.4 * s));
  doc.setTextColor(...COLORS.navy);
  doc.text('BTTC', cx, top + 4.45 * s, { align: 'center' });

  // Open book emblem in gold/white center
  doc.setDrawColor(255, 255, 255);
  doc.setFillColor(255, 255, 255);
  doc.setLineWidth(0.3);
  const bookY = midY - 2.6 * s;
  // Left page
  doc.lines(
    [
      [-5.2 * s, -0.9 * s],
      [0, 4.6 * s],
      [5.2 * s, 0.9 * s],
      [0, -4.6 * s],
    ],
    cx - 0.3 * s,
    bookY,
    [1, 1],
    'F',
    true
  );
  // Right page
  doc.lines(
    [
      [5.2 * s, -0.9 * s],
      [0, 4.6 * s],
      [-5.2 * s, 0.9 * s],
      [0, -4.6 * s],
    ],
    cx + 0.3 * s,
    bookY,
    [1, 1],
    'F',
    true
  );
  // Spine line
  doc.setDrawColor(...COLORS.navy);
  doc.setLineWidth(0.35);
  doc.line(cx, bookY - 0.1 * s, cx, bookY + 4.7 * s);

  // Small subtle base star/dot
  doc.setFillColor(...COLORS.gold);
  doc.circle(cx, bot - 4.3 * s, 1.15 * s, 'F');

  // Unused helper suppression guard
  void right;
}

/**
 * Draws the full formal institutional letterhead on Page 1.
 * Returns the next Y coordinate below the letterhead divider.
 */
function drawFirstPageLetterhead(doc: jsPDF, meta: AdmissionsReportMeta): number {
  // Top full-bleed institutional band
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, PAGE_W, 3.6, 'F');
  doc.setFillColor(...COLORS.gold);
  doc.rect(0, 3.6, PAGE_W, 1.1, 'F');

  // Subtle corner frame lines
  const headerTop = 10;

  // Real official college badge (with vector crest fallback)
  const badgeUri = getCollegeBadgeDataUri();
  if (badgeUri) {
    doc.addImage(badgeUri, 'PNG', MARGIN_X, headerTop + 4.2, 23.5, 15.5);
  } else {
    drawCollegeCrest(doc, MARGIN_X + 11.5, headerTop + 12.2, 23);
  }

  // Institutional Title Block
  const textX = MARGIN_X + 27;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...COLORS.goldDark);
  doc.text('REPUBLIC OF KENYA   |   MINISTRY OF EDUCATION', textX, headerTop + 3.2);

  doc.setFont('times', 'bold');
  doc.setFontSize(19.5);
  doc.setTextColor(...COLORS.navy);
  doc.text(COLLEGE_INFO.name.toUpperCase(), textX, headerTop + 10.6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...COLORS.blue);
  doc.text('OFFICE OF THE REGISTRAR  -  ADMISSIONS & ACADEMIC REGISTRY', textX, headerTop + 15.6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...COLORS.muted);
  doc.text(
    `${COLLEGE_INFO.postalAddress}  |  ${COLLEGE_INFO.county}  |  Tel: ${COLLEGE_INFO.phones.slice(0, 2).join(' / ')}`,
    textX,
    headerTop + 20.1
  );
  doc.text(`Email: ${COLLEGE_INFO.email}  |  Official Admissions Portal Registry`, textX, headerTop + 23.7);

  // Right-aligned Report Metadata Card
  const metaW = 73;
  const metaX = PAGE_W - MARGIN_X - metaW;
  const metaY = headerTop + 0.2;
  const metaH = 24.4;

  doc.setFillColor(...COLORS.surface);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(metaX, metaY, metaW, metaH, 1.4, 1.4, 'FD');

  // Thin gold top rule inside meta card
  doc.setFillColor(...COLORS.gold);
  doc.rect(metaX, metaY, metaW, 0.9, 'F');

  const metaRows: Array<[string, string]> = [
    ['REF NO.', meta.reportRef],
    ['GENERATED', formatDateTime(meta.generatedAt)],
    ['PREPARED BY', safeText(meta.preparedByName, 26)],
    ['DESIGNATION', safeText(formatRoleLabel(meta.preparedByRole), 26)],
  ];

  let my = metaY + 5.8;
  for (const [label, val] of metaRows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...COLORS.muted);
    doc.text(label, metaX + 3.4, my);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(...COLORS.ink);
    doc.text(val, metaX + metaW - 3.4, my, { align: 'right' });
    my += 4.9;
  }

  // Double-line institutional divider
  const divY = headerTop + 28.4;
  doc.setDrawColor(...COLORS.navy);
  doc.setLineWidth(0.75);
  doc.line(MARGIN_X, divY, PAGE_W - MARGIN_X, divY);
  doc.setDrawColor(...COLORS.gold);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, divY + 1.2, PAGE_W - MARGIN_X, divY + 1.2);

  return divY + 6.4;
}

/**
 * Draws the sleek running mini-letterhead on continuation pages (Page 2+).
 */
function drawContinuationHeader(doc: jsPDF, meta: AdmissionsReportMeta): number {
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, PAGE_W, 2.2, 'F');
  doc.setFillColor(...COLORS.gold);
  doc.rect(0, 2.2, PAGE_W, 0.7, 'F');

  const badgeUri = getCollegeBadgeDataUri();
  if (badgeUri) {
    doc.addImage(badgeUri, 'PNG', MARGIN_X, 5.8, 9.2, 6.1);
  } else {
    drawCollegeCrest(doc, MARGIN_X + 4.4, 9.6, 8.8);
  }

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('BORABU TEACHERS TRAINING COLLEGE', MARGIN_X + 10.6, 9.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...COLORS.muted);
  doc.text('Admissions Registry Queue Report (Continued)', MARGIN_X + 10.6, 12.6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...COLORS.blue);
  doc.text(`Ref: ${meta.reportRef}`, PAGE_W - MARGIN_X, 9.2, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...COLORS.muted);
  doc.text(
    `Status: ${safeText(meta.filterStatusLabel, 24)}  |  Programme: ${safeText(meta.filterProgrammeLabel, 24)}`,
    PAGE_W - MARGIN_X,
    12.6,
    { align: 'right' }
  );

  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, 15.6, PAGE_W - MARGIN_X, 15.6);

  return 20.4;
}

const COLUMNS = [
  { key: 'num', label: '#', width: 8, align: 'center' as const },
  { key: 'applicant', label: 'Applicant Name & Contact', width: 54, align: 'left' as const },
  { key: 'course', label: 'Course', width: 27, align: 'left' as const },
  { key: 'index', label: 'KCSE Index No.', width: 28, align: 'left' as const },
  { key: 'grade', label: 'Mean / Yr', width: 18, align: 'center' as const },
  { key: 'precheck', label: 'Pre-Check', width: 19, align: 'center' as const },
  { key: 'payment', label: 'Fee Status', width: 19, align: 'center' as const },
  { key: 'status', label: 'Application Status', width: 32, align: 'center' as const },
  { key: 'submitted', label: 'Submitted', width: 23, align: 'center' as const },
  { key: 'notes', label: 'Serial / Review Note', width: 41, align: 'left' as const },
]; // Sum = 269mm exact

function formatShortProgramme(name: string, maxLen = 25): string {
  const shortened = name
    .replace(/Upgrade Diploma in Primary Teacher Education/i, 'Upgrade Primary Dip.')
    .replace(/Upgrade Diploma in Secondary Teacher Education/i, 'Upgrade Sec. Dip.')
    .replace(/Upgrade Diploma in /i, 'Upgrade Dip. ')
    .replace(/Diploma in /i, 'Dip. ')
    .replace(/Certificate in /i, 'Cert. ')
    .replace(/Early Childhood Development (?:and|&) Education/i, 'Early Childhood')
    .replace(/Early Childhood Teacher Education/i, 'Early Childhood')
    .replace(/Teacher Education/i, 'Ed.')
    .replace(/Secondary/i, 'Sec.')
    .trim();
  return safeText(shortened, maxLen);
}

function drawTableHeader(doc: jsPDF, y: number): number {
  const headerH = 8.2;
  doc.setFillColor(...COLORS.navy);
  doc.rect(MARGIN_X, y, CONTENT_W, headerH, 'F');
  doc.setFillColor(...COLORS.gold);
  doc.rect(MARGIN_X, y + headerH - 0.65, CONTENT_W, 0.65, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.9);
  doc.setTextColor(...COLORS.white);

  let cx = MARGIN_X;
  for (const col of COLUMNS) {
    if (col.align === 'center') {
      doc.text(col.label.toUpperCase(), cx + col.width / 2, y + 5.1, { align: 'center' });
    } else {
      doc.text(col.label.toUpperCase(), cx + 2.2, y + 5.1);
    }
    cx += col.width;
  }

  return y + headerH;
}

function drawExecutiveSummary(
  doc: jsPDF,
  y: number,
  rows: AdmissionsReportRow[],
  meta: AdmissionsReportMeta
): number {
  // Title & Filter Criteria Bar
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.navy);
  doc.text('Admissions Registry Queue Report', MARGIN_X, y + 1);

  const searchDisplay = meta.filterSearch ? `"${safeText(meta.filterSearch, 36)}"` : 'None';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.muted);
  doc.text(
    `Status Filter: ${safeText(meta.filterStatusLabel, 28)}   |   Programme: ${safeText(meta.filterProgrammeLabel, 38)}   |   Search Query: ${searchDisplay}   |   Records: ${rows.length}`,
    MARGIN_X,
    y + 5.8
  );

  // Subtle classification tag on the right
  doc.setFillColor(...COLORS.goldSoft);
  doc.setDrawColor(...COLORS.gold);
  doc.setLineWidth(0.28);
  const tagW = 46;
  doc.roundedRect(PAGE_W - MARGIN_X - tagW, y - 3.6, tagW, 6.2, 0.9, 0.9, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...COLORS.goldDark);
  doc.text('OFFICIAL REGISTRY EXPORT', PAGE_W - MARGIN_X - tagW / 2, y + 0.5, { align: 'center' });

  y += 9.5;

  // Compute summary metrics
  const total = rows.length;
  const eligibleCount = rows.filter((r) => r.eligible === true).length;
  const admittedCount = rows.filter((r) => r.status === 'letter_issued').length;
  const submittedCount = rows.filter((r) => r.status === 'submitted').length;
  const rejectedCount = rows.filter((r) => r.status === 'rejected').length;
  const ineligibleCount = rows.filter((r) => r.status === 'eligibility_failed').length;
  const draftCount = rows.filter((r) => r.status === 'draft').length;
  const paidCount = rows.filter((r) => r.paymentStatus === 'paid').length;

  const pct = (n: number) => (total > 0 ? `${Math.round((n / total) * 100)}%` : '0%');

  const kpis: Array<{
    label: string;
    value: string;
    sub: string;
    accent: readonly [number, number, number];
  }> = [
    {
      label: 'MATCHING APPLICATIONS',
      value: String(total),
      sub: total === 1 ? '1 record across all pages' : `All ${total} matching records`,
      accent: COLORS.navy,
    },
    {
      label: 'PRE-CHECK ELIGIBLE',
      value: `${eligibleCount} (${pct(eligibleCount)})`,
      sub: `${total - eligibleCount} pending or did not pass`,
      accent: COLORS.green,
    },
    {
      label: 'ADMITTED / UNDER REVIEW',
      value: `${admittedCount} / ${submittedCount}`,
      sub: `${rejectedCount + ineligibleCount} declined · ${draftCount} draft`,
      accent: COLORS.gold,
    },
    {
      label: 'APPLICATION FEES VERIFIED',
      value: `${paidCount} (${pct(paidCount)})`,
      sub: `${total - paidCount} pending or unpaid`,
      accent: COLORS.blue,
    },
  ];

  const gap = 4.2;
  const cardW = (CONTENT_W - gap * 3) / 4;
  const cardH = 17.5;

  kpis.forEach((kpi, idx) => {
    const cx = MARGIN_X + idx * (cardW + gap);
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, y, cardW, cardH, 1.2, 1.2, 'FD');

    // Thin top accent stripe
    doc.setFillColor(...kpi.accent);
    doc.rect(cx, y, cardW, 1.0, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...COLORS.muted);
    doc.text(kpi.label, cx + 3.8, y + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...COLORS.ink);
    doc.text(kpi.value, cx + 3.8, y + 11.4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(...COLORS.muted);
    doc.text(safeText(kpi.sub.replace('·', '|'), 42), cx + 3.8, y + 15.2);
  });

  y += cardH + 3.6;

  // Compact Status Distribution Stacked Bar
  if (total > 0) {
    const barH = 3.2;
    const segments: Array<{ label: string; count: number; color: readonly [number, number, number] }> = [
      { label: 'Admitted', count: admittedCount, color: [22, 101, 52] },
      { label: 'Submitted', count: submittedCount, color: [181, 121, 43] },
      { label: 'Rejected', count: rejectedCount, color: [153, 27, 27] },
      { label: 'Ineligible', count: ineligibleCount, color: [190, 60, 60] },
      { label: 'Draft', count: draftCount, color: [148, 163, 184] },
    ];

    doc.setFillColor(...COLORS.slateBg);
    doc.rect(MARGIN_X, y, CONTENT_W, barH, 'F');

    let bx = MARGIN_X;
    for (const seg of segments) {
      if (seg.count <= 0) continue;
      const segW = (seg.count / total) * CONTENT_W;
      doc.setFillColor(...seg.color);
      doc.rect(bx, y, segW, barH, 'F');
      bx += segW;
    }

    // Legend inline below bar
    let lx = MARGIN_X;
    const ly = y + 6.4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    for (const seg of segments) {
      if (seg.count <= 0) continue;
      doc.setFillColor(...seg.color);
      doc.rect(lx, ly - 2.1, 2.4, 2.4, 'F');
      const labelText = `${seg.label}: ${seg.count} (${pct(seg.count)})`;
      doc.setTextColor(...COLORS.text);
      doc.text(labelText, lx + 3.5, ly);
      lx += doc.getTextWidth(labelText) + 9;
    }

    y += 9.8;
  } else {
    y += 2;
  }

  return y;
}

function drawAnalyticalSummaryAndSignOff(
  doc: jsPDF,
  startY: number,
  rows: AdmissionsReportRow[],
  meta: AdmissionsReportMeta,
  qrDataUrl: string,
  digest: string
): void {
  let y = startY;

  // 1. Programme Breakdown & KCSE Grade Distribution (if rows > 0)
  if (rows.length > 0) {
    const byProgramme = new Map<
      string,
      { code: string; name: string; total: number; eligible: number; admitted: number; paid: number }
    >();
    const gradeOrder = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E', 'N/A'];
    const gradeCounts = new Map<string, number>();

    for (const r of rows) {
      const key = r.programmeCode || 'OTHER';
      const existing = byProgramme.get(key) || {
        code: key,
        name: r.programmeName || key,
        total: 0,
        eligible: 0,
        admitted: 0,
        paid: 0,
      };
      existing.total += 1;
      if (r.eligible) existing.eligible += 1;
      if (r.status === 'letter_issued') existing.admitted += 1;
      if (r.paymentStatus === 'paid') existing.paid += 1;
      byProgramme.set(key, existing);

      const g = (r.kcseMeanGrade || 'N/A').trim().toUpperCase();
      gradeCounts.set(g, (gradeCounts.get(g) || 0) + 1);
    }

    const progList = Array.from(byProgramme.values()).sort((a, b) => b.total - a.total).slice(0, 10);
    const activeGrades = Array.from(gradeCounts.entries()).sort((a, b) => {
      const ia = gradeOrder.indexOf(a[0]);
      const ib = gradeOrder.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    const summaryHeight = Math.max(24, 14 + progList.length * 5.8, 14 + activeGrades.length * 5.2);
    if (y + summaryHeight > PAGE_H - 18) {
      doc.addPage();
      y = drawContinuationHeader(doc, meta);
    }

    y += 3;
    const leftW = 168;
    const rightW = CONTENT_W - leftW - 6;

    // Left panel: Summary by Programme
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.navy);
    doc.text('Summary by Academic Programme', MARGIN_X, y + 3.2);

    const ptY = y + 5.2;
    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.rect(MARGIN_X, ptY, leftW, 6.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLORS.navy);
    doc.text('CODE', MARGIN_X + 2.4, ptY + 4.2);
    doc.text('PROGRAMME', MARGIN_X + 22, ptY + 4.2);
    doc.text('TOTAL', MARGIN_X + leftW - 58, ptY + 4.2, { align: 'right' });
    doc.text('ELIGIBLE', MARGIN_X + leftW - 39, ptY + 4.2, { align: 'right' });
    doc.text('ADMITTED', MARGIN_X + leftW - 20, ptY + 4.2, { align: 'right' });
    doc.text('PAID', MARGIN_X + leftW - 3, ptY + 4.2, { align: 'right' });

    let py = ptY + 6.2;
    progList.forEach((p, idx) => {
      if (idx % 2 === 1) {
        doc.setFillColor(...COLORS.zebra);
        doc.rect(MARGIN_X, py, leftW, 5.6, 'F');
      }
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.18);
      doc.line(MARGIN_X, py + 5.6, MARGIN_X + leftW, py + 5.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.7);
      doc.setTextColor(...COLORS.blue);
      doc.text(safeText(p.code, 10), MARGIN_X + 2.4, py + 3.9);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.text);
      doc.text(safeText(p.name, 62), MARGIN_X + 22, py + 3.9);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...COLORS.ink);
      doc.text(String(p.total), MARGIN_X + leftW - 58, py + 3.9, { align: 'right' });
      doc.setTextColor(...COLORS.green);
      doc.text(String(p.eligible), MARGIN_X + leftW - 39, py + 3.9, { align: 'right' });
      doc.setTextColor(...COLORS.navy);
      doc.text(String(p.admitted), MARGIN_X + leftW - 20, py + 3.9, { align: 'right' });
      doc.setTextColor(...COLORS.goldDark);
      doc.text(String(p.paid), MARGIN_X + leftW - 3, py + 3.9, { align: 'right' });

      py += 5.6;
    });

    // Summary Totals Footer Row
    const totTotal = progList.reduce((sum, p) => sum + p.total, 0);
    const totElig = progList.reduce((sum, p) => sum + p.eligible, 0);
    const totAdm = progList.reduce((sum, p) => sum + p.admitted, 0);
    const totPaid = progList.reduce((sum, p) => sum + p.paid, 0);

    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.navy);
    doc.setLineWidth(0.3);
    doc.rect(MARGIN_X, py, leftW, 6.0, 'F');
    doc.line(MARGIN_X, py, MARGIN_X + leftW, py);
    doc.line(MARGIN_X, py + 6.0, MARGIN_X + leftW, py + 6.0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.7);
    doc.setTextColor(...COLORS.navy);
    doc.text('TOTAL (ALL PROGRAMMES)', MARGIN_X + 2.4, py + 4.1);
    doc.text(String(totTotal), MARGIN_X + leftW - 58, py + 4.1, { align: 'right' });
    doc.setTextColor(...COLORS.green);
    doc.text(String(totElig), MARGIN_X + leftW - 39, py + 4.1, { align: 'right' });
    doc.setTextColor(...COLORS.navy);
    doc.text(String(totAdm), MARGIN_X + leftW - 20, py + 4.1, { align: 'right' });
    doc.setTextColor(...COLORS.goldDark);
    doc.text(String(totPaid), MARGIN_X + leftW - 3, py + 4.1, { align: 'right' });
    py += 6.0;

    // Right panel: KCSE Mean Grade Distribution (vector bar chart)
    const rx = MARGIN_X + leftW + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.navy);
    doc.text('KCSE Mean Grade Distribution', rx, y + 3.2);

    const boxTop = y + 5.2;
    const boxH = Math.max(16, 6 + activeGrades.length * 5.2);
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(rx, boxTop, rightW, boxH, 1, 1, 'FD');

    const maxCount = Math.max(...activeGrades.map(([, c]) => c), 1);
    let gy = boxTop + 5.2;
    const barMaxW = rightW - 34;

    for (const [grade, count] of activeGrades) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...COLORS.ink);
      doc.text(safeText(grade, 6), rx + 3.5, gy);

      doc.setFillColor(...COLORS.slateBg);
      doc.rect(rx + 14, gy - 2.6, barMaxW, 3.2, 'F');

      const w = (count / maxCount) * barMaxW;
      doc.setFillColor(...COLORS.blue);
      doc.rect(rx + 14, gy - 2.6, Math.max(1.2, w), 3.2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...COLORS.muted);
      doc.text(String(count), rx + rightW - 3.5, gy, { align: 'right' });

      gy += 5.2;
    }

    y = Math.max(py, boxTop + boxH) + 7;
  }

  // 2. Official Certification & Sign-Off Block (kept together cleanly)
  const signOffH = 44;
  if (y + signOffH > PAGE_H - 16) {
    doc.addPage();
    y = drawContinuationHeader(doc, meta) + 4;
  }

  doc.setFillColor(...COLORS.surface);
  doc.setDrawColor(...COLORS.borderDark);
  doc.setLineWidth(0.32);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, signOffH, 1.4, 1.4, 'FD');
  doc.setFillColor(...COLORS.navy);
  doc.rect(MARGIN_X, y, CONTENT_W, 1.1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.navy);
  doc.text('OFFICIAL REGISTRY CERTIFICATION & APPROVAL', MARGIN_X + 4.5, y + 6.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...COLORS.text);
  doc.text(
    'This report accurately reflects the Borabu Teachers Training College online Admissions Registry queue matching the filters listed on Page 1 at the time of generation.',
    MARGIN_X + 4.5,
    y + 10.6
  );

  // Three signature blocks + Dedicated Official Stamp Box + QR Verification Column
  const sigAreaW = CONTENT_W - 96;
  const sigGap = 6;
  const sigW = (sigAreaW - sigGap * 2) / 3;
  const sigY = y + 26.2;
  const signers: Array<[string, string]> = [
    ['PREPARED BY', `${safeText(meta.preparedByName, 22)}`],
    ['VERIFIED BY', 'College Registrar (Admissions)'],
    ['APPROVED BY', 'Principal, Borabu TTC'],
  ];

  signers.forEach(([title, caption], i) => {
    const sx = MARGIN_X + 4.5 + i * (sigW + sigGap);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...COLORS.muted);
    doc.text(title, sx, sigY - 9.8);

    doc.setDrawColor(...COLORS.navy);
    doc.setLineWidth(0.35);
    doc.line(sx, sigY, sx + sigW, sigY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...COLORS.ink);
    doc.text(caption, sx, sigY + 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...COLORS.muted);
    doc.text('Date: _____ / _____ / ________', sx, sigY + 9.2);
  });

  // Dedicated Official Stamp Box (never overlapping QR code)
  const stampX = MARGIN_X + sigAreaW + 10;
  const stampW = 34;
  const stampY = y + 13.8;
  const stampH = 24.8;
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.borderDark);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.roundedRect(stampX, stampY, stampW, stampH, 1.2, 1.2, 'FD');
  doc.setLineDashPattern([], 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(...COLORS.muted);
  doc.text('OFFICIAL COLLEGE', stampX + stampW / 2, stampY + 11.2, { align: 'center' });
  doc.text('RUBBER STAMP', stampX + stampW / 2, stampY + 14.8, { align: 'center' });

  // QR Verification Column
  const qrBoxX = MARGIN_X + CONTENT_W - 44;
  doc.setDrawColor(...COLORS.borderDark);
  doc.setLineWidth(0.25);
  doc.line(qrBoxX - 4, y + 5, qrBoxX - 4, y + signOffH - 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(...COLORS.navy);
  doc.text('RECORD INTEGRITY QR', qrBoxX + 19.5, y + 7.2, { align: 'center' });

  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.2);
  doc.rect(qrBoxX + 7.5, y + 8.6, 24, 24, 'FD');
  doc.addImage(qrDataUrl, 'PNG', qrBoxX + 8.5, y + 9.6, 22, 22);

  doc.setFont('courier', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(...COLORS.muted);
  doc.text(`SHA-256: ${digest.slice(0, 16).toUpperCase()}`, qrBoxX + 19.5, y + 36.2, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.4);
  doc.text('Scan to verify record digest', qrBoxX + 19.5, y + 39.6, { align: 'center' });
}

function drawFooters(doc: jsPDF, meta: AdmissionsReportMeta) {
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const fy = PAGE_H - 9.5;

    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, fy - 3.6, PAGE_W - MARGIN_X, fy - 3.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      `${COLLEGE_INFO.name}  |  Confidential Official Registry Record  |  Protected under Kenya Data Protection Act, 2019`,
      MARGIN_X,
      fy
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...COLORS.navy);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN_X, fy, { align: 'right' });

    doc.setFont('courier', 'normal');
    doc.setFontSize(6.1);
    doc.setTextColor(...COLORS.muted);
    doc.text(meta.reportRef, PAGE_W - MARGIN_X - 24, fy, { align: 'right' });
  }
}

export async function generateAdmissionsQueueReportPdf(
  rows: AdmissionsReportRow[],
  meta: AdmissionsReportMeta
): Promise<{ buffer: Buffer; digest: string }> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: `Borabu TTC Admissions Registry Queue Report (${meta.reportRef})`,
    subject: 'Official Admissions Queue Export',
    author: `${COLLEGE_INFO.name} - Office of the Registrar`,
    keywords: 'Borabu TTC, Admissions, Registry, Official Report',
    creator: 'Borabu TTC Admissions Portal',
  });

  // Compute tamper-evident SHA-256 integrity digest over exported records + ref
  const digestPayload = JSON.stringify({
    ref: meta.reportRef,
    filters: [meta.filterStatusLabel, meta.filterProgrammeLabel, meta.filterSearch],
    ids: rows.map((r) => `${r.id}:${r.status}:${r.paymentStatus}:${r.kcseMeanGrade}`),
  });
  const digest = crypto.createHash('sha256').update(digestPayload).digest('hex');

  const qrContent =
    meta.verificationUrl ||
    `${COLLEGE_INFO.shortName} | REF:${meta.reportRef} | ROWS:${rows.length} | SHA256:${digest.slice(0, 16).toUpperCase()}`;

  const qrDataUrl = await QRCode.toDataURL(qrContent, {
    margin: 1,
    width: 180,
    color: { dark: '#142439', light: '#ffffff' },
  });

  // Page 1 Letterhead + Executive Summary
  let y = drawFirstPageLetterhead(doc, meta);
  y = drawExecutiveSummary(doc, y, rows, meta);

  // Table Heading
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.navy);
  doc.text('Applicant Registry Listing', MARGIN_X, y + 2.8);
  y += 4.6;

  // Draw Header
  y = drawTableHeader(doc, y);

  if (rows.length === 0) {
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.rect(MARGIN_X, y, CONTENT_W, 20, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    doc.text('No Matching Applications Found', PAGE_W / 2, y + 8.6, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      'Zero records matched the active status, programme, and search criteria at the time this report was generated.',
      PAGE_W / 2,
      y + 13.8,
      { align: 'center' }
    );
    y += 26;
  } else {
    const rowH = 10.6;
    const maxY = PAGE_H - 16.5;

    rows.forEach((row, index) => {
      if (y + rowH > maxY) {
        doc.addPage();
        y = drawContinuationHeader(doc, meta);
        y = drawTableHeader(doc, y);
      }

      // Alternating subtle zebra striping
      if (index % 2 === 1) {
        doc.setFillColor(...COLORS.zebra);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
      } else {
        doc.setFillColor(...COLORS.white);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
      }

      // Bottom hairline border
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.18);
      doc.line(MARGIN_X, y + rowH, MARGIN_X + CONTENT_W, y + rowH);

      let cx = MARGIN_X;
      const midTextY = y + 4.8;
      const subTextY = y + 8.1;

      // 1. #
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...COLORS.muted);
      doc.text(String(index + 1), cx + COLUMNS[0].width / 2, y + 6.2, { align: 'center' });
      cx += COLUMNS[0].width;

      // 2. Applicant Name & Contact
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLORS.ink);
      doc.text(safeText(row.fullName, 36), cx + 2.2, midTextY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.3);
      doc.setTextColor(...COLORS.muted);
      const contactLine = [row.email, row.phone].filter(Boolean).join('  |  ');
      doc.text(safeText(contactLine, 46), cx + 2.2, subTextY);
      cx += COLUMNS[1].width;

      // 3. Course
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(...COLORS.blue);
      doc.text(safeText(row.programmeCode, 11), cx + 2.2, midTextY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.7);
      doc.setTextColor(...COLORS.muted);
      doc.text(formatShortProgramme(row.programmeName, 25), cx + 2.2, subTextY);
      cx += COLUMNS[2].width;

      // 4. KCSE Index No.
      doc.setFont('courier', 'bold');
      doc.setFontSize(7.1);
      doc.setTextColor(...COLORS.ink);
      doc.text(safeText(row.kcseIndexNo || 'N/A', 16), cx + 2.2, y + 6.2);
      cx += COLUMNS[3].width;

      // 5. Mean Grade / Year
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.7);
      doc.setTextColor(...COLORS.ink);
      doc.text(safeText(row.kcseMeanGrade || 'N/A', 6), cx + COLUMNS[4].width / 2, midTextY, {
        align: 'center',
      });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.1);
      doc.setTextColor(...COLORS.muted);
      doc.text(row.kcseYear ? String(row.kcseYear) : '-', cx + COLUMNS[4].width / 2, subTextY, {
        align: 'center',
      });
      cx += COLUMNS[4].width;

      // 6. Pre-Check
      const preLabel = row.status === 'draft' ? 'DRAFT' : row.eligible ? 'PASS' : 'FAIL';
      const preColor: readonly [number, number, number] =
        row.status === 'draft' ? COLORS.slateText : row.eligible ? COLORS.green : COLORS.red;
      const preBg: readonly [number, number, number] =
        row.status === 'draft' ? COLORS.slateBg : row.eligible ? COLORS.greenBg : COLORS.redBg;
      doc.setFillColor(...preBg);
      doc.roundedRect(cx + 2.2, y + 3.1, COLUMNS[5].width - 4.4, 4.6, 0.7, 0.7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.1);
      doc.setTextColor(...preColor);
      doc.text(preLabel, cx + COLUMNS[5].width / 2, y + 6.2, { align: 'center' });
      cx += COLUMNS[5].width;

      // 7. Fee Payment
      const pay = getPaymentDisplay(row.paymentStatus);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...pay.text);
      doc.text(pay.label, cx + COLUMNS[6].width / 2, row.paymentReference ? midTextY : y + 6.2, {
        align: 'center',
      });
      if (row.paymentReference) {
        doc.setFont('courier', 'normal');
        doc.setFontSize(5.4);
        doc.setTextColor(...COLORS.muted);
        doc.text(safeText(row.paymentReference, 14), cx + COLUMNS[6].width / 2, subTextY, {
          align: 'center',
        });
      }
      cx += COLUMNS[6].width;

      // 8. Application Status
      const st = getStatusDisplay(row.status);
      doc.setFillColor(...st.bg);
      doc.roundedRect(cx + 1.8, y + 3.1, COLUMNS[7].width - 3.6, 4.6, 0.7, 0.7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.1);
      doc.setTextColor(...st.text);
      doc.text(st.label, cx + COLUMNS[7].width / 2, y + 6.2, { align: 'center' });
      cx += COLUMNS[7].width;

      // 9. Submitted Date
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...COLORS.text);
      doc.text(formatDate(row.submittedAt), cx + COLUMNS[8].width / 2, y + 6.2, { align: 'center' });
      cx += COLUMNS[8].width;

      // 10. Serial / Review Note
      if (row.serialNumber) {
        doc.setFont('courier', 'bold');
        doc.setFontSize(6.3);
        doc.setTextColor(...COLORS.blue);
        doc.text(safeText(row.serialNumber, 28), cx + 2.2, row.reviewNotes ? midTextY : y + 6.2);
        if (row.reviewNotes) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(5.8);
          doc.setTextColor(...COLORS.muted);
          doc.text(safeText(row.reviewNotes, 32), cx + 2.2, subTextY);
        }
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.3);
        doc.setTextColor(...COLORS.muted);
        const fallbackNote =
          row.reviewNotes || (row.status === 'submitted' ? 'Awaiting panel decision' : row.status === 'draft' ? 'Incomplete draft' : '-');
        const noteLines = doc.splitTextToSize(safeText(fallbackNote, 62), COLUMNS[9].width - 4.4) as string[];
        if (noteLines.length > 1) {
          doc.text(noteLines[0], cx + 2.2, midTextY);
          doc.text(noteLines[1], cx + 2.2, subTextY);
        } else {
          doc.text(noteLines[0] || '-', cx + 2.2, y + 6.2);
        }
      }

      y += rowH;
    });

    // Subtle outer border for table closing edge
    y += 4;
  }

  // Analytical Summary & Official Sign-Off
  drawAnalyticalSummaryAndSignOff(doc, y, rows, meta, qrDataUrl, digest);

  // Page X of Y Footers across every page
  drawFooters(doc, meta);

  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  return { buffer: pdfBuffer, digest };
}

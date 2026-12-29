import fs from 'fs';
import path from 'path';
import { jsPDF } from 'jspdf';
import { COLLEGE_INFO } from './collegeInfo';
import { CLEARANCE_DEPARTMENTS, type ClearanceFormData } from './clearanceConstants';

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
    // Fallback cleanly without image
  }
  cachedBadgeDataUri = null;
  return null;
}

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

export function generateClearanceFormPdf(form: ClearanceFormData): Buffer {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = 210;
  const pageH = 297;
  const marginX = 12;
  const contentW = pageW - marginX * 2; // 186mm

  // Official palette
  const navy = [20, 36, 57] as const;
  const gold = [181, 121, 43] as const;
  const slateBg = [241, 245, 249] as const;
  const border = [100, 116, 139] as const;
  const ink = [15, 23, 42] as const;
  const muted = [71, 85, 105] as const;

  // Top navy & gold bars
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageW, 5.5, 'F');
  doc.setFillColor(...gold);
  doc.rect(0, 5.5, pageW, 1.5, 'F');

  // College badge on left
  const badge = getCollegeBadgeDataUri();
  const textStartX = badge ? marginX + 20 : pageW / 2;
  if (badge) {
    try {
      doc.addImage(badge, 'PNG', marginX, 10, 17, 17);
    } catch {
      // ignore invalid image
    }
  }

  // Letterhead text
  doc.setTextColor(...navy);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.text('BORABU TEACHERS TRAINING COLLEGE', badge ? textStartX : pageW / 2, 16, {
    align: badge ? 'left' : 'center',
  });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...muted);
  doc.text(
    safeText(`${COLLEGE_INFO.postalAddress} | ${COLLEGE_INFO.county} | Tel: ${COLLEGE_INFO.phones.slice(0, 2).join(' / ')}`, 140),
    badge ? textStartX : pageW / 2,
    21,
    { align: badge ? 'left' : 'center' }
  );
  doc.text(
    safeText(`Email: ${COLLEGE_INFO.email} | Website: www.borabuttc.ac.ke`, 140),
    badge ? textStartX : pageW / 2,
    25.2,
    { align: badge ? 'left' : 'center' }
  );

  // Header divider
  doc.setDrawColor(...navy);
  doc.setLineWidth(0.7);
  doc.line(marginX, 30, pageW - marginX, 30);

  // Form title
  doc.setTextColor(...navy);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('STUDENT CLEARANCE FORM', pageW / 2, 36.5, { align: 'center' });
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.5);
  doc.line(pageW / 2 - 30, 38, pageW / 2 + 30, 38);

  // Trainee details box
  const boxY = 41;
  const boxH = 30;
  doc.setFillColor(...slateBg);
  doc.setDrawColor(...border);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, boxY, contentW, boxH, 1.5, 1.5, 'FD');

  const leftColX = marginX + 3.5;
  const rightColX = marginX + contentW / 2 + 2;
  const drawField = (label: string, value: string, x: number, y: number, maxChars: number) => {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...navy);
    doc.text(label, x, y);
    const labelW = doc.getTextWidth(label) + 1.5;
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(...ink);
    const display = safeText(value, maxChars) || '___________________________';
    doc.text(display, x + labelW, y);
  };

  drawField('Full Name:', form.fullName, leftColX, boxY + 6.5, 36);
  drawField('Admission No:', form.admissionNo, rightColX, boxY + 6.5, 28);
  drawField('National ID No:', form.idNumber, leftColX, boxY + 13.5, 30);
  drawField('Phone No:', form.phone, rightColX, boxY + 13.5, 28);
  drawField('Programme:', form.programme, leftColX, boxY + 20.5, 38);
  drawField('Year / Class:', form.yearOfStudy, rightColX, boxY + 20.5, 26);
  drawField('Reason:', form.reason, leftColX, boxY + 27.2, 38);
  drawField('Date:', form.clearanceDate, rightColX, boxY + 27.2, 24);

  // Instruction note
  doc.setFont('Helvetica', 'italic');
  doc.setFontSize(7.6);
  doc.setTextColor(...muted);
  doc.text(
    'This trainee must obtain clearance signatures and official rubber stamps from every department below before collecting certificates, transcripts, or transfer documents.',
    marginX,
    75.5,
    { maxWidth: contentW }
  );

  // Table geometry (fits all 12 departments cleanly on 1 A4 page)
  const colWidths = [8, 72, 28, 28, 23, 27]; // sums to 186mm
  const colX: number[] = [];
  let runningX = marginX;
  for (const w of colWidths) {
    colX.push(runningX);
    runningX += w;
  }

  let y = 82;
  const headerH = 8.5;

  // Table header
  doc.setFillColor(...navy);
  doc.rect(marginX, y, contentW, headerH, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7.6);
  const headers = ['#', 'Department / Section & Requirement', 'Officer Name', 'Status / Balance', 'Signature', 'Date & Stamp'];
  headers.forEach((h, i) => {
    const align = i === 0 ? 'center' : 'left';
    const textX = i === 0 ? colX[i] + colWidths[i] / 2 : colX[i] + 2;
    doc.text(h, textX, y + 5.5, { align });
  });
  y += headerH;

  const rowH = 14.2; // 12 * 14.2 = 170.4mm -> ends at y = 260.9mm, leaving ample room for sign-off & footer
  doc.setDrawColor(...border);
  doc.setLineWidth(0.25);

  for (let i = 0; i < CLEARANCE_DEPARTMENTS.length; i++) {
    const dept = CLEARANCE_DEPARTMENTS[i];
    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y, contentW, rowH, 'F');
    }

    // Outer & column borders
    doc.rect(marginX, y, contentW, rowH);
    for (let c = 1; c < colX.length; c++) {
      doc.line(colX[c], y, colX[c], y + rowH);
    }

    // Serial number
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...navy);
    doc.text(`${dept.no}.`, colX[0] + colWidths[0] / 2, y + 5.2, { align: 'center' });

    // Department name
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.7);
    doc.setTextColor(...ink);
    const deptTitleLines = doc.splitTextToSize(safeText(dept.department, 80), colWidths[1] - 4);
    doc.text(deptTitleLines.slice(0, 2), colX[1] + 2, y + 4.4);

    // Requirement description
    const afterTitleY = y + 4.4 + deptTitleLines.slice(0, 2).length * 3.1;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...muted);
    const itemLines = doc.splitTextToSize(safeText(dept.item, 140), colWidths[1] - 4);
    doc.text(itemLines.slice(0, 2), colX[1] + 2, afterTitleY);

    y += rowH;
  }

  // Final sign-off block
  const signY = y + 9;
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...navy);
  doc.text('Student Signature: ____________________________________', marginX, signY);
  doc.text('Date: _____________________', marginX + 128, signY);

  doc.text("Principal's Approval & Official Stamp: ___________________", marginX, signY + 11);
  doc.text('Date: _____________________', marginX + 128, signY + 11);

  // Subtle box for Official Stamp on bottom right
  doc.setDrawColor(...border);
  doc.setLineDashPattern([1, 1], 0);
  doc.rect(pageW - marginX - 38, signY - 1, 38, 15);
  doc.setLineDashPattern([], 0);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(...muted);
  doc.text('OFFICIAL STAMP', pageW - marginX - 19, signY + 7.5, { align: 'center' });

  // Footer bar
  doc.setFillColor(...navy);
  doc.rect(0, pageH - 7, pageW, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(
    'Borabu Teachers Training College | Official Trainee Clearance Sheet | Present across all listed departments',
    pageW / 2,
    pageH - 2.6,
    { align: 'center' }
  );

  return Buffer.from(doc.output('arraybuffer'));
}

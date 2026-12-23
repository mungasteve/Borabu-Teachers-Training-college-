/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { sanitizeEmail, sanitizeString, validatePhoneNumber } from '@/lib/security';
import {
  getPublicSiteContent,
  getSiteSection,
  isSafePublicUrl,
  setSiteSection,
  type CollegeProfileContent,
  type FaqEntry,
  type FeeScheduleContent,
  type GalleryEntry,
  type LeadershipMember,
  type SiteSectionKey,
} from '@/lib/siteContent';
import type { OfficialFeeLine } from '@/lib/collegeInfo';

const ADMIN_ROLES = ['admissions_officer', 'admin', 'super_admin'];
const ALLOWED_SECTIONS: SiteSectionKey[] = [
  'fee_structure',
  'college_profile',
  'leadership_directory',
  'faqs_list',
  'gallery_items',
];
const ALLOWED_FAQ_CATS = ['admissions', 'fees', 'programmes', 'campus', 'certification'] as const;

function clean(val: unknown, max: number): string {
  return sanitizeString(String(val ?? '')).slice(0, max).trim();
}

function cleanAmount(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 100000000) return null;
  return Math.round(num * 100) / 100;
}

function sanitizeFeeLines(raw: unknown): OfficialFeeLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 60).map((item, idx) => {
    const obj = (item || {}) as Record<string, unknown>;
    return {
      sno: Number.isFinite(Number(obj.sno)) ? Number(obj.sno) : idx + 1,
      votehead: clean(obj.votehead, 160),
      year1: cleanAmount(obj.year1),
      year2: cleanAmount(obj.year2),
      year3: cleanAmount(obj.year3),
      isSubtotal: Boolean(obj.isSubtotal),
      isTotal: Boolean(obj.isTotal),
      isGrandTotal: Boolean(obj.isGrandTotal),
      isTermRow: Boolean(obj.isTermRow),
    };
  });
}

function sanitizeFeeStructure(raw: Record<string, unknown>): FeeScheduleContent | { error: string } {
  const scanImageUrl = String(raw.scanImageUrl ?? '').trim();
  if (!isSafePublicUrl(scanImageUrl)) {
    return { error: 'Scanned fee document link must be a relative path (/) or http(s) URL.' };
  }

  return {
    badgeLabel: clean(raw.badgeLabel, 120),
    pageTitle: clean(raw.pageTitle, 140),
    pageDescription: clean(raw.pageDescription, 600),
    sheetCollegeName: clean(raw.sheetCollegeName, 140),
    sheetTitle: clean(raw.sheetTitle, 180),
    sheetSubtitle: clean(raw.sheetSubtitle, 200),
    footnote: clean(raw.footnote, 800),
    scanImageUrl,
    scanDownloadName: clean(raw.scanDownloadName || 'Borabu-TTC-Fees-Structure.jpeg', 120),
    coreItems: sanitizeFeeLines(raw.coreItems),
    otherItems: sanitizeFeeLines(raw.otherItems),
    termlyBreakdown: sanitizeFeeLines(raw.termlyBreakdown),
    otherProgrammesNote: clean(raw.otherProgrammesNote, 1000),
    otherProgrammesSubnote: clean(raw.otherProgrammesSubnote, 1000),
    nonBoardingNote: clean(raw.nonBoardingNote || 'See Accounts Office', 120),
  };
}

function sanitizeCollegeProfile(raw: Record<string, unknown>): CollegeProfileContent | { error: string } {
  const mapsUrl = String(raw.mapsUrl ?? '').trim();
  if (!isSafePublicUrl(mapsUrl)) {
    return { error: 'Maps link must be a valid http(s) URL.' };
  }

  const phonesRaw = Array.isArray(raw.phones)
    ? raw.phones
    : typeof raw.phones === 'string'
    ? raw.phones.split(/[,|]/)
    : [];
  const phones: string[] = [];
  for (const entry of phonesRaw.slice(0, 6)) {
    const cleanedPhone = clean(entry, 40);
    if (!cleanedPhone) continue;
    const phoneCheck = validatePhoneNumber(cleanedPhone, { label: 'College hotline' });
    if (!phoneCheck.valid) {
      return { error: `Invalid college phone number "${cleanedPhone}". ${phoneCheck.error || ''}`.trim() };
    }
    phones.push(cleanedPhone);
  }

  const rawEmail = clean(raw.email, 140);
  if (rawEmail) {
    const emailCheck = sanitizeEmail(rawEmail);
    if (!emailCheck.valid) {
      return { error: emailCheck.error || 'Please enter a valid college email address.' };
    }
  }

  return {
    name: clean(raw.name, 140),
    shortName: clean(raw.shortName, 60),
    postalAddress: clean(raw.postalAddress, 180),
    physicalLocation: clean(raw.physicalLocation, 240),
    county: clean(raw.county, 120),
    phones,
    email: rawEmail ? rawEmail.toLowerCase() : '',
    officeHours: clean(raw.officeHours, 160),
    mapsUrl,
    bankName: clean(raw.bankName, 120),
    bankBranch: clean(raw.bankBranch, 120),
    accountName: clean(raw.accountName, 160),
    accountNumber: clean(raw.accountNumber, 80),
    mpesaPaybill: clean(raw.mpesaPaybill, 40),
    mpesaAccountFormat: clean(raw.mpesaAccountFormat, 80),
    historyParagraph1: clean(raw.historyParagraph1, 1500),
    historyParagraph2: clean(raw.historyParagraph2, 1500),
    mission: clean(raw.mission, 800),
    vision: clean(raw.vision, 800),
    motto: clean(raw.motto, 300),
    mottoSubtext: clean(raw.mottoSubtext, 300),
    heroAnnouncement: clean(raw.heroAnnouncement, 160),
  };
}

function sanitizeLeadership(raw: unknown): LeadershipMember[] | { error: string } {
  if (!Array.isArray(raw)) return { error: 'Leadership directory must be a list.' };
  const result: LeadershipMember[] = [];
  for (let i = 0; i < Math.min(raw.length, 60); i++) {
    const obj = (raw[i] || {}) as Record<string, unknown>;
    const photoUrl = String(obj.photoUrl ?? '').trim();
    if (!isSafePublicUrl(photoUrl)) {
      return { error: `Invalid photo link for "${clean(obj.office, 60)}".` };
    }
    const office = clean(obj.office, 140);
    if (!office) continue;
    result.push({
      id: clean(obj.id || `ldr-${i + 1}`, 80),
      tier: clean(obj.tier || 'Academic, Welfare & Support Offices', 100),
      office,
      personName: clean(obj.personName, 140),
      statusNote: clean(obj.statusNote, 140),
      unit: clean(obj.unit, 180),
      bio: clean(obj.bio, 600),
      photoUrl,
    });
  }
  return result;
}

function sanitizeFaqs(raw: unknown): FaqEntry[] | { error: string } {
  if (!Array.isArray(raw)) return { error: 'FAQs must be a list.' };
  const result: FaqEntry[] = [];
  for (let i = 0; i < Math.min(raw.length, 80); i++) {
    const obj = (raw[i] || {}) as Record<string, unknown>;
    const question = clean(obj.question, 400);
    const answer = clean(obj.answer, 2000);
    if (!question || !answer) continue;
    const rawCat = String(obj.category || 'admissions');
    const category = (ALLOWED_FAQ_CATS as readonly string[]).includes(rawCat)
      ? (rawCat as FaqEntry['category'])
      : 'admissions';
    result.push({
      id: clean(obj.id || `faq-${i + 1}`, 80),
      category,
      question,
      answer,
    });
  }
  return result;
}

function sanitizeGallery(raw: unknown): GalleryEntry[] | { error: string } {
  if (!Array.isArray(raw)) return { error: 'Gallery items must be a list.' };
  const result: GalleryEntry[] = [];
  for (let i = 0; i < Math.min(raw.length, 80); i++) {
    const obj = (raw[i] || {}) as Record<string, unknown>;
    const title = clean(obj.title, 160);
    const imageUrl = String(obj.imageUrl ?? '').trim();
    if (!title || !imageUrl) continue;
    if (!isSafePublicUrl(imageUrl)) {
      return { error: `Invalid image link for "${title}".` };
    }
    result.push({
      id: clean(obj.id || `gal-${i + 1}`, 80),
      title,
      category: clean(obj.category || 'Campus Life', 80),
      description: clean(obj.description, 600),
      imageUrl,
    });
  }
  return result;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const section = searchParams.get('section') as SiteSectionKey | null;

    if (section) {
      if (!ALLOWED_SECTIONS.includes(section)) {
        return NextResponse.json({ error: 'Unknown content section.' }, { status: 400 });
      }
      const data = await getSiteSection(section);
      return NextResponse.json(
        { section, data },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const content = await getPublicSiteContent();
    return NextResponse.json(content, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Load site content error:', error);
    return NextResponse.json(
      { error: 'Unable to load site content.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const section = String(body.section || '') as SiteSectionKey;

    if (!ALLOWED_SECTIONS.includes(section)) {
      return NextResponse.json({ error: 'Invalid content section.' }, { status: 400 });
    }

    let cleaned: unknown;
    switch (section) {
      case 'fee_structure':
        cleaned = sanitizeFeeStructure((body.data || {}) as Record<string, unknown>);
        break;
      case 'college_profile':
        cleaned = sanitizeCollegeProfile((body.data || {}) as Record<string, unknown>);
        break;
      case 'leadership_directory':
        cleaned = sanitizeLeadership(body.data);
        break;
      case 'faqs_list':
        cleaned = sanitizeFaqs(body.data);
        break;
      case 'gallery_items':
        cleaned = sanitizeGallery(body.data);
        break;
    }

    if (cleaned && typeof cleaned === 'object' && 'error' in cleaned) {
      return NextResponse.json({ error: (cleaned as { error: string }).error }, { status: 400 });
    }

    const updatedAt = await setSiteSection(section, cleaned, user.id);

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: `update_${section}`,
          entity: 'SiteContent',
          entityId: section,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json({ success: true, section, data: cleaned, updatedAt });
  } catch (error) {
    console.error('Update site content error:', error);
    return NextResponse.json(
      { error: 'Failed to save site content changes.' },
      { status: 500 }
    );
  }
}

export const PATCH = PUT;

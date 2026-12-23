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
import { createNews, isSafePublicUrl, listNews } from '@/lib/siteContent';

const ADMIN_ROLES = ['admissions_officer', 'admin', 'super_admin'];

function clean(val: unknown, max: number): string {
  return sanitizeString(String(val ?? '')).slice(0, max).trim();
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAllParam = searchParams.get('includeAll') === 'true';
    const category = searchParams.get('category') || 'all';

    let includeUnpublished = false;
    if (includeAllParam) {
      const user = await getSessionUser();
      if (user && ADMIN_ROLES.includes(user.role)) {
        includeUnpublished = true;
      }
    }

    const articles = await listNews({ includeUnpublished, category });
    return NextResponse.json(
      { articles },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch news error:', error);
    return NextResponse.json(
      { error: 'Unable to load news announcements.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const title = clean(body.title, 200);
    const category = clean(body.category || 'General', 60);
    const dateLabel = clean(
      body.dateLabel ||
        new Date().toLocaleDateString('en-US', {
          month: 'long',
          day: '2-digit',
          year: 'numeric',
        }),
      60
    );
    const excerpt = clean(body.excerpt, 1000);
    const articleBody = clean(body.body || '', 10000);
    const ctaLabel = clean(body.ctaLabel || 'Learn More', 60);
    const ctaHref = String(body.ctaHref || '/news').trim();
    const isPublished = body.isPublished !== false;

    if (!title || !excerpt) {
      return NextResponse.json(
        { error: 'Headline and summary are required.' },
        { status: 400 }
      );
    }

    if (!isSafePublicUrl(ctaHref)) {
      return NextResponse.json(
        { error: 'Button link must be a valid relative path (/) or http(s) URL.' },
        { status: 400 }
      );
    }

    const article = await createNews({
      title,
      category,
      dateLabel,
      excerpt,
      body: articleBody,
      ctaLabel: ctaLabel || 'Learn More',
      ctaHref: ctaHref || '/news',
      isPublished,
      createdById: user.id,
    });

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'create_news',
          entity: 'NewsArticle',
          entityId: article.id,
        },
      });
    } catch {
      // Audit log failure should not block content creation
    }

    return NextResponse.json({ article }, { status: 201 });
  } catch (error) {
    console.error('Create news error:', error);
    return NextResponse.json(
      { error: 'Failed to publish announcement.' },
      { status: 500 }
    );
  }
}

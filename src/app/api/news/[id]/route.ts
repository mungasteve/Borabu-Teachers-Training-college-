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
import { deleteNews, getNewsById, isSafePublicUrl, updateNews } from '@/lib/siteContent';

const ADMIN_ROLES = ['admissions_officer', 'admin', 'super_admin'];

function clean(val: unknown, max: number): string {
  return sanitizeString(String(val ?? '')).slice(0, max).trim();
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const article = await getNewsById(id);
    if (!article) {
      return NextResponse.json({ error: 'Announcement not found.' }, { status: 404 });
    }
    if (!article.isPublished) {
      const user = await getSessionUser();
      if (!user || !ADMIN_ROLES.includes(user.role)) {
        return NextResponse.json({ error: 'Announcement not found.' }, { status: 404 });
      }
    }
    return NextResponse.json({ article });
  } catch (error) {
    console.error('Get news error:', error);
    return NextResponse.json({ error: 'Failed to load announcement.' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const updates: Record<string, string | boolean> = {};

    if (body.title !== undefined) {
      const title = clean(body.title, 200);
      if (!title) {
        return NextResponse.json({ error: 'Headline cannot be empty.' }, { status: 400 });
      }
      updates.title = title;
    }
    if (body.category !== undefined) updates.category = clean(body.category, 60);
    if (body.dateLabel !== undefined) updates.dateLabel = clean(body.dateLabel, 60);
    if (body.excerpt !== undefined) {
      const excerpt = clean(body.excerpt, 1000);
      if (!excerpt) {
        return NextResponse.json({ error: 'Summary cannot be empty.' }, { status: 400 });
      }
      updates.excerpt = excerpt;
    }
    if (body.body !== undefined) updates.body = clean(body.body, 10000);
    if (body.ctaLabel !== undefined) updates.ctaLabel = clean(body.ctaLabel, 60);
    if (body.ctaHref !== undefined) {
      const href = String(body.ctaHref || '').trim();
      if (!isSafePublicUrl(href)) {
        return NextResponse.json(
          { error: 'Button link must be a valid relative path (/) or http(s) URL.' },
          { status: 400 }
        );
      }
      updates.ctaHref = href || '/news';
    }
    if (body.isPublished !== undefined) {
      updates.isPublished = Boolean(body.isPublished);
    }

    const updated = await updateNews(id, updates);
    if (!updated) {
      return NextResponse.json({ error: 'Announcement not found.' }, { status: 404 });
    }

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'update_news',
          entity: 'NewsArticle',
          entityId: id,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json({ article: updated });
  } catch (error) {
    console.error('Update news error:', error);
    return NextResponse.json({ error: 'Failed to update announcement.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { id } = await params;
    const ok = await deleteNews(id);
    if (!ok) {
      return NextResponse.json({ error: 'Announcement not found.' }, { status: 404 });
    }

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'delete_news',
          entity: 'NewsArticle',
          entityId: id,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete news error:', error);
    return NextResponse.json({ error: 'Failed to delete announcement.' }, { status: 500 });
  }
}

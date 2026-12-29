/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { clearStudentAvatar, getStudentAvatar, saveStudentAvatar } from '@/lib/studentProfile';

const STAFF_ROLES = ['admissions_officer', 'admin', 'super_admin'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

// GET: Serve authenticated user's profile photo (staff may query ?userId=<id>)
export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get('userId')?.trim();

    let targetUserId = user.id;
    if (requestedUserId && requestedUserId !== user.id) {
      if (!STAFF_ROLES.includes(user.role)) {
        return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
      }
      targetUserId = requestedUserId;
    }

    const avatar = await getStudentAvatar(targetUserId);
    if (!avatar || !ALLOWED_IMAGE_TYPES.has(avatar.mimeType)) {
      return NextResponse.json({ error: 'Profile photo not found.' }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(avatar.buffer), {
      status: 200,
      headers: {
        'Content-Type': avatar.mimeType,
        'Content-Length': String(avatar.buffer.byteLength),
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Fetch avatar error:', error);
    return NextResponse.json({ error: 'Failed to load profile photo.' }, { status: 500 });
  }
}

// POST: Upload or replace the logged-in user's profile photo
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json({ error: 'Invalid upload request.' }, { status: 400 });
    }

    const file = formData.get('avatar');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Please select an image file to upload.' }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: 'Profile photo must be smaller than 2 MB.' },
        { status: 400 }
      );
    }

    const mimeType = file.type.toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: 'Only JPEG, PNG, or WebP images are allowed for profile photos.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!matchesImageMagicBytes(buffer, mimeType)) {
      return NextResponse.json(
        { error: 'The uploaded file does not appear to be a valid image.' },
        { status: 400 }
      );
    }

    const saved = await saveStudentAvatar(user.id, buffer, mimeType);

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'update_profile_avatar',
          entity: 'User',
          entityId: user.id,
        },
      });
    } catch (auditErr) {
      console.warn('Avatar upload audit log warning:', auditErr);
    }

    return NextResponse.json({
      message: 'Profile photo updated successfully.',
      avatarUrl: saved.avatarUrl,
      avatarUpdatedAt: saved.avatarUpdatedAt,
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    return NextResponse.json({ error: 'Failed to save profile photo.' }, { status: 500 });
  }
}

// DELETE: Remove the logged-in user's profile photo
export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    await clearStudentAvatar(user.id);

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'remove_profile_avatar',
          entity: 'User',
          entityId: user.id,
        },
      });
    } catch (auditErr) {
      console.warn('Avatar delete audit log warning:', auditErr);
    }

    return NextResponse.json({ message: 'Profile photo removed.' });
  } catch (error) {
    console.error('Delete avatar error:', error);
    return NextResponse.json({ error: 'Failed to remove profile photo.' }, { status: 500 });
  }
}

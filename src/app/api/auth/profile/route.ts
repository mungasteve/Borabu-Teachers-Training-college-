/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser, hashPassword } from '@/lib/auth';
import { sanitizePhone, sanitizeString, validatePasswordStrength } from '@/lib/security';

// GET: Retrieve user profile
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        mailingAddress: true,
        kinName: true,
        kinPhone: true,
        kinRelation: true,
        mfaEnabled: true,
      },
    });

    return NextResponse.json({ user: fullUser });
  } catch (error: any) {
    console.error('Fetch profile error:', error);
    return NextResponse.json(
      { error: 'Internal server error while loading profile.' },
      { status: 500 }
    );
  }
}

// PATCH: Update user profile & credentials
export async function PATCH(req: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const {
      fullName,
      phone,
      mailingAddress,
      kinName,
      kinPhone,
      kinRelation,
      password,
      mfaEnabled,
    } = body ?? {};

    const updateData: Record<string, unknown> = {};

    if (fullName !== undefined) updateData.fullName = sanitizeString(fullName).slice(0, 120);
    if (phone !== undefined) updateData.phone = sanitizePhone(phone).slice(0, 20);
    if (mailingAddress !== undefined) updateData.mailingAddress = sanitizeString(mailingAddress).slice(0, 240);
    if (kinName !== undefined) updateData.kinName = sanitizeString(kinName).slice(0, 120);
    if (kinPhone !== undefined) updateData.kinPhone = sanitizePhone(kinPhone).slice(0, 20);
    if (kinRelation !== undefined) updateData.kinRelation = sanitizeString(kinRelation).slice(0, 60);
    
    if (typeof mfaEnabled === 'boolean') {
      updateData.mfaEnabled = mfaEnabled;
      if (mfaEnabled) {
        updateData.mfaSecret = crypto.randomBytes(16).toString('hex').toUpperCase();
      } else {
        updateData.mfaSecret = null;
      }
    }

    if (typeof password === 'string' && password.trim() !== '') {
      const pwCheck = validatePasswordStrength(password);
      if (!pwCheck.valid) {
        return NextResponse.json(
          { error: pwCheck.message || 'Password does not meet strength requirements.' },
          { status: 400 }
        );
      }
      updateData.passwordHash = hashPassword(password);
    }

    const updatedUser = await prisma.user.update({
      where: { id: sessionUser.id },
      data: updateData,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        mailingAddress: true,
        kinName: true,
        kinPhone: true,
        kinRelation: true,
        mfaEnabled: true,
      },
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        actorId: sessionUser.id,
        action: 'update_profile',
        entity: 'User',
        entityId: sessionUser.id,
      },
    });

    return NextResponse.json({
      message: 'Profile settings updated successfully.',
      user: updatedUser,
    });
  } catch (error: any) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      { error: 'Internal server error while saving settings.' },
      { status: 500 }
    );
  }
}

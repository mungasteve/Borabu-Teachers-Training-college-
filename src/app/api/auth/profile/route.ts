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
import { sanitizeString, validatePasswordStrength, validatePhoneNumber } from '@/lib/security';
import { validateFullName } from '@/lib/validation';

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

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid profile update payload.' }, { status: 400 });
    }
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

    if (fullName !== undefined) {
      const nameCheck = validateFullName(sanitizeString(fullName));
      if (!nameCheck.valid) {
        return NextResponse.json({ error: nameCheck.error || 'Please enter a valid full name.' }, { status: 400 });
      }
      updateData.fullName = nameCheck.value;
    }
    if (phone !== undefined) {
      const phoneCheck = validatePhoneNumber(phone, { label: 'Phone number' });
      if (!phoneCheck.valid) {
        return NextResponse.json({ error: phoneCheck.error || 'Please enter a valid phone number.' }, { status: 400 });
      }
      updateData.phone = phoneCheck.value;
    }
    if (mailingAddress !== undefined) updateData.mailingAddress = sanitizeString(mailingAddress).slice(0, 240);
    if (kinName !== undefined) updateData.kinName = sanitizeString(kinName).slice(0, 120);
    if (kinPhone !== undefined) {
      const rawKinPhone = typeof kinPhone === 'string' ? kinPhone.trim() : '';
      if (rawKinPhone === '') {
        updateData.kinPhone = '';
      } else {
        const kinPhoneCheck = validatePhoneNumber(rawKinPhone, { label: 'Next of kin phone number' });
        if (!kinPhoneCheck.valid) {
          return NextResponse.json(
            { error: kinPhoneCheck.error || 'Please enter a valid next of kin phone number.' },
            { status: 400 }
          );
        }
        updateData.kinPhone = kinPhoneCheck.value;
      }
    }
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

    // Create Audit Log (non-fatal)
    try {
      await prisma.auditLog.create({
        data: {
          actorId: sessionUser.id,
          action: 'update_profile',
          entity: 'User',
          entityId: sessionUser.id,
        },
      });
    } catch (auditErr) {
      console.warn('Profile audit log warning:', auditErr);
    }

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

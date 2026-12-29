/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { comparePassword, getSessionUser, hashPassword } from '@/lib/auth';
import { sanitizeString, validatePasswordStrength, validatePhoneNumber } from '@/lib/security';
import {
  validateEmail,
  validateFullName,
  validateKenyanIdNumber,
} from '@/lib/validation';
import {
  computeProfileCompletion,
  GENDER_OPTIONS,
  getStudentProfile,
  KCSE_GRADES,
  KENYAN_COUNTIES,
  KIN_RELATIONS,
  PWD_OPTIONS,
  upsertStudentProfile,
  type UpsertStudentProfileInput,
} from '@/lib/studentProfile';

const ALLOWED_GENDERS = new Set<string>(GENDER_OPTIONS);
const ALLOWED_COUNTIES = new Set<string>(KENYAN_COUNTIES);
const ALLOWED_GRADES = new Set<string>(KCSE_GRADES);
const ALLOWED_KIN_RELATIONS = new Set<string>(KIN_RELATIONS);
const ALLOWED_PWD = new Set<string>(PWD_OPTIONS);

function buildFullProfileResponse(
  baseUser: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    role: string;
    isVerified: boolean;
    mailingAddress: string | null;
    kinName: string | null;
    kinPhone: string | null;
    kinRelation: string | null;
    createdAt: Date;
  },
  extended: Awaited<ReturnType<typeof getStudentProfile>>
) {
  const { percentage, missingSections } = computeProfileCompletion({
    fullName: baseUser.fullName,
    phone: baseUser.phone,
    mailingAddress: baseUser.mailingAddress,
    kinName: baseUser.kinName,
    kinPhone: baseUser.kinPhone,
    dateOfBirth: extended.dateOfBirth,
    gender: extended.gender,
    idNumber: extended.idNumber,
    county: extended.county,
    highSchool: extended.highSchool,
    kcseIndexNo: extended.kcseIndexNo,
    kcseMeanGrade: extended.kcseMeanGrade,
    hasAvatar: extended.hasAvatar,
  });

  return {
    ...baseUser,
    ...extended,
    profileCompletion: percentage,
    missingSections,
  };
}

// GET: Retrieve user profile
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const [fullUser, extended] = await Promise.all([
      prisma.user.findUnique({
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
          createdAt: true,
        },
      }),
      getStudentProfile(user.id),
    ]);

    if (!fullUser) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { user: buildFullProfileResponse(fullUser, extended) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error: unknown) {
    console.error('Fetch profile error:', error);
    return NextResponse.json(
      { error: 'Internal server error while loading profile.' },
      { status: 500 }
    );
  }
}

// PATCH: Update user profile, personal data & credentials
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
      kinEmail,
      dateOfBirth,
      gender,
      idNumber,
      nationality,
      county,
      subCounty,
      altPhone,
      bio,
      highSchool,
      kcseIndexNo,
      kcseYear,
      kcseMeanGrade,
      pwdStatus,
      pwdDetails,
      currentPassword,
      password,
    } = body as Record<string, unknown>;

    const userUpdateData: Record<string, unknown> = {};
    const extendedUpdateData: UpsertStudentProfileInput = {};

    // --- Core User Table Fields ---
    if (fullName !== undefined) {
      const nameCheck = validateFullName(sanitizeString(fullName));
      if (!nameCheck.valid) {
        return NextResponse.json({ error: nameCheck.error || 'Please enter a valid full name.' }, { status: 400 });
      }
      userUpdateData.fullName = nameCheck.value;
    }

    if (phone !== undefined) {
      const phoneCheck = validatePhoneNumber(phone, { label: 'Primary phone number' });
      if (!phoneCheck.valid) {
        return NextResponse.json({ error: phoneCheck.error || 'Please enter a valid phone number.' }, { status: 400 });
      }
      userUpdateData.phone = phoneCheck.value;
    }

    if (mailingAddress !== undefined) {
      userUpdateData.mailingAddress = sanitizeString(mailingAddress).slice(0, 240);
    }

    if (kinName !== undefined) {
      userUpdateData.kinName = sanitizeString(kinName).slice(0, 120);
    }

    if (kinPhone !== undefined) {
      const rawKinPhone = typeof kinPhone === 'string' ? kinPhone.trim() : '';
      if (rawKinPhone === '') {
        userUpdateData.kinPhone = '';
      } else {
        const kinPhoneCheck = validatePhoneNumber(rawKinPhone, { label: 'Next of kin phone number' });
        if (!kinPhoneCheck.valid) {
          return NextResponse.json(
            { error: kinPhoneCheck.error || 'Please enter a valid next of kin phone number.' },
            { status: 400 }
          );
        }
        userUpdateData.kinPhone = kinPhoneCheck.value;
      }
    }

    if (kinRelation !== undefined) {
      const rel = sanitizeString(kinRelation).slice(0, 60);
      if (rel !== '' && !ALLOWED_KIN_RELATIONS.has(rel)) {
        return NextResponse.json({ error: 'Please select a valid next of kin relationship.' }, { status: 400 });
      }
      userUpdateData.kinRelation = rel;
    }

    // --- Extended StudentProfile Fields ---
    if (dateOfBirth !== undefined) {
      const rawDob = sanitizeString(dateOfBirth);
      if (rawDob === '') {
        extendedUpdateData.dateOfBirth = '';
      } else {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDob)) {
          return NextResponse.json({ error: 'Date of birth must be in YYYY-MM-DD format.' }, { status: 400 });
        }
        const parsedDob = new Date(`${rawDob}T00:00:00Z`);
        const currentYear = new Date().getUTCFullYear();
        const dobYear = parsedDob.getUTCFullYear();
        if (Number.isNaN(parsedDob.getTime()) || dobYear < currentYear - 100 || dobYear > currentYear - 13) {
          return NextResponse.json(
            { error: 'Please enter a valid date of birth (applicant must be at least 13 years old).' },
            { status: 400 }
          );
        }
        extendedUpdateData.dateOfBirth = rawDob;
      }
    }

    if (gender !== undefined) {
      const g = sanitizeString(gender);
      if (g !== '' && !ALLOWED_GENDERS.has(g)) {
        return NextResponse.json({ error: 'Please select a valid gender option.' }, { status: 400 });
      }
      extendedUpdateData.gender = g;
    }

    if (idNumber !== undefined) {
      const rawId = sanitizeString(idNumber);
      if (rawId === '') {
        extendedUpdateData.idNumber = '';
      } else {
        const idCheck = validateKenyanIdNumber(rawId);
        if (!idCheck.valid) {
          return NextResponse.json(
            { error: idCheck.error || 'Enter a valid National ID or Birth Certificate number.' },
            { status: 400 }
          );
        }
        extendedUpdateData.idNumber = idCheck.value;
      }
    }

    if (nationality !== undefined) {
      const nat = sanitizeString(nationality).slice(0, 60);
      extendedUpdateData.nationality = nat || 'Kenyan';
    }

    if (county !== undefined) {
      const c = sanitizeString(county);
      if (c !== '' && !ALLOWED_COUNTIES.has(c)) {
        return NextResponse.json({ error: 'Please select a valid Kenyan county.' }, { status: 400 });
      }
      extendedUpdateData.county = c;
    }

    if (subCounty !== undefined) {
      extendedUpdateData.subCounty = sanitizeString(subCounty).slice(0, 80);
    }

    if (altPhone !== undefined) {
      const rawAlt = typeof altPhone === 'string' ? altPhone.trim() : '';
      if (rawAlt === '') {
        extendedUpdateData.altPhone = '';
      } else {
        const altCheck = validatePhoneNumber(rawAlt, { label: 'Alternate phone number' });
        if (!altCheck.valid) {
          return NextResponse.json(
            { error: altCheck.error || 'Please enter a valid alternate phone number.' },
            { status: 400 }
          );
        }
        extendedUpdateData.altPhone = altCheck.value;
      }
    }

    if (bio !== undefined) {
      extendedUpdateData.bio = sanitizeString(bio).slice(0, 300);
    }

    if (highSchool !== undefined) {
      extendedUpdateData.highSchool = sanitizeString(highSchool).slice(0, 140);
    }

    if (kcseIndexNo !== undefined) {
      const rawIdx = sanitizeString(kcseIndexNo).replace(/\s+/g, '');
      if (rawIdx === '') {
        extendedUpdateData.kcseIndexNo = '';
      } else {
        if (!/^[0-9/\\-]{5,25}$/.test(rawIdx)) {
          return NextResponse.json(
            { error: 'KCSE Index Number should contain only digits and slashes (e.g. 12345678001/2024).' },
            { status: 400 }
          );
        }
        extendedUpdateData.kcseIndexNo = rawIdx;
      }
    }

    if (kcseYear !== undefined) {
      const rawYear = sanitizeString(kcseYear);
      if (rawYear === '') {
        extendedUpdateData.kcseYear = '';
      } else {
        const y = Number(rawYear);
        const currentYear = new Date().getUTCFullYear();
        if (!Number.isInteger(y) || y < 1989 || y > currentYear) {
          return NextResponse.json(
            { error: `KCSE year must be between 1989 and ${currentYear}.` },
            { status: 400 }
          );
        }
        extendedUpdateData.kcseYear = String(y);
      }
    }

    if (kcseMeanGrade !== undefined) {
      const gr = sanitizeString(kcseMeanGrade).toUpperCase();
      if (gr !== '' && !ALLOWED_GRADES.has(gr)) {
        return NextResponse.json({ error: 'Please select a valid KCSE mean grade.' }, { status: 400 });
      }
      extendedUpdateData.kcseMeanGrade = gr;
    }

    if (pwdStatus !== undefined) {
      const p = sanitizeString(pwdStatus);
      if (p !== '' && !ALLOWED_PWD.has(p)) {
        return NextResponse.json({ error: 'Invalid accessibility preference value.' }, { status: 400 });
      }
      extendedUpdateData.pwdStatus = p || 'No';
    }

    if (pwdDetails !== undefined) {
      extendedUpdateData.pwdDetails = sanitizeString(pwdDetails).slice(0, 240);
    }

    if (kinEmail !== undefined) {
      const rawKinEmail = typeof kinEmail === 'string' ? kinEmail.trim() : '';
      if (rawKinEmail === '') {
        extendedUpdateData.kinEmail = '';
      } else {
        const emailCheck = validateEmail(rawKinEmail);
        if (!emailCheck.valid) {
          return NextResponse.json(
            { error: emailCheck.error || 'Please enter a valid next of kin email address.' },
            { status: 400 }
          );
        }
        extendedUpdateData.kinEmail = emailCheck.value;
      }
    }

    // --- Password Update (requires verified current password) ---
    if (typeof password === 'string' && password.trim() !== '') {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        return NextResponse.json(
          { error: 'Please enter your current password to set a new password.' },
          { status: 400 }
        );
      }
      const existing = await prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { passwordHash: true },
      });
      if (!existing || !comparePassword(currentPassword, existing.passwordHash)) {
        return NextResponse.json(
          { error: 'Your current password is incorrect.' },
          { status: 401 }
        );
      }
      const pwCheck = validatePasswordStrength(password);
      if (!pwCheck.valid) {
        return NextResponse.json(
          { error: pwCheck.message || 'Password does not meet strength requirements.' },
          { status: 400 }
        );
      }
      userUpdateData.passwordHash = hashPassword(password);
    }

    const updatedUser =
      Object.keys(userUpdateData).length > 0
        ? await prisma.user.update({
            where: { id: sessionUser.id },
            data: userUpdateData,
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
              createdAt: true,
            },
          })
        : await prisma.user.findUnique({
            where: { id: sessionUser.id },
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
              createdAt: true,
            },
          });

    if (!updatedUser) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    const updatedExtended =
      Object.keys(extendedUpdateData).length > 0
        ? await upsertStudentProfile(sessionUser.id, extendedUpdateData)
        : await getStudentProfile(sessionUser.id);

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
      message: 'Profile details updated successfully.',
      user: buildFullProfileResponse(updatedUser, updatedExtended),
    });
  } catch (error: unknown) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      { error: 'Internal server error while saving settings.' },
      { status: 500 }
    );
  }
}

/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { sanitizeString } from '@/lib/security';

const ADMIN_ROLES = ['admissions_officer', 'admin', 'super_admin'];

function clean(val: unknown, max: number): string {
  return sanitizeString(String(val ?? '')).slice(0, max).trim();
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeInactiveParam = searchParams.get('includeInactive') === 'true';

    let includeInactive = false;
    if (includeInactiveParam) {
      const user = await getSessionUser();
      if (user && ADMIN_ROLES.includes(user.role)) {
        includeInactive = true;
      }
    }

    const programmes = await prisma.programme.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { name: 'asc' },
    });

    const formatted = programmes.map((p) => {
      let minGradeRequirement: Record<string, unknown> = { meanGrade: 'C', subjects: {} };
      let feesStructure: unknown[] = [];
      try {
        minGradeRequirement = JSON.parse(p.minGradeRequirement);
      } catch {
        // Fallback to default
      }
      try {
        feesStructure = JSON.parse(p.feesStructure);
      } catch {
        // Fallback to empty array
      }
      return {
        ...p,
        minGradeRequirement,
        feesStructure,
      };
    });

    return NextResponse.json(
      { programmes: formatted },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (error: unknown) {
    console.error('Fetch programmes error:', error);
    return NextResponse.json(
      { error: 'Internal server error while fetching programmes.' },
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
    const name = clean(body.name, 180);
    const code = clean(body.code, 24).toUpperCase();
    const level = clean(body.level || 'Diploma', 60);
    const duration = clean(body.duration || '3 Years (9 Terms)', 80);
    const intakePeriod = clean(body.intakePeriod || 'September / May', 80);
    const intakeCapacity = Math.max(1, Math.min(10000, Number(body.intakeCapacity) || 100));
    const isActive = body.isActive !== false;

    if (!name || !code) {
      return NextResponse.json(
        { error: 'Programme name and unique code are required.' },
        { status: 400 }
      );
    }

    const minGradeRequirement =
      body.minGradeRequirement && typeof body.minGradeRequirement === 'object'
        ? body.minGradeRequirement
        : { meanGrade: 'C', subjects: {} };

    const feesStructure = Array.isArray(body.feesStructure) ? body.feesStructure : [];

    const created = await prisma.programme.create({
      data: {
        name,
        code,
        level,
        duration,
        intakePeriod,
        intakeCapacity,
        isActive,
        minGradeRequirement: JSON.stringify(minGradeRequirement),
        feesStructure: JSON.stringify(feesStructure),
      },
    });

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'create_programme',
          entity: 'Programme',
          entityId: created.id,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json(
      {
        programme: {
          ...created,
          minGradeRequirement,
          feesStructure,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('Unique constraint') || message.includes('UNIQUE constraint')) {
      return NextResponse.json(
        { error: 'A programme with this code already exists.' },
        { status: 409 }
      );
    }
    console.error('Create programme error:', error);
    return NextResponse.json(
      { error: 'Internal server error while creating programme.' },
      { status: 500 }
    );
  }
}

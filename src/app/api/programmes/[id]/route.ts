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
    const {
      minGradeRequirement,
      intakeCapacity,
      intakePeriod,
      isActive,
      feesStructure,
      name,
      code,
      level,
      duration,
    } = body;

    const programme = await prisma.programme.findUnique({
      where: { id },
    });

    if (!programme) {
      return NextResponse.json({ error: 'Programme not found.' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) {
      const cleanedName = clean(name, 180);
      if (!cleanedName) {
        return NextResponse.json({ error: 'Programme name cannot be empty.' }, { status: 400 });
      }
      updateData.name = cleanedName;
    }
    if (code !== undefined) {
      const cleanedCode = clean(code, 24).toUpperCase();
      if (!cleanedCode) {
        return NextResponse.json({ error: 'Programme code cannot be empty.' }, { status: 400 });
      }
      updateData.code = cleanedCode;
    }
    if (level !== undefined) updateData.level = clean(level, 60);
    if (duration !== undefined) updateData.duration = clean(duration, 80);
    if (intakePeriod !== undefined) updateData.intakePeriod = clean(intakePeriod, 80);
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (intakeCapacity !== undefined) {
      const cap = Number(intakeCapacity);
      if (!Number.isFinite(cap) || cap < 1 || cap > 10000) {
        return NextResponse.json(
          { error: 'Intake capacity must be between 1 and 10,000.' },
          { status: 400 }
        );
      }
      updateData.intakeCapacity = Math.round(cap);
    }
    if (minGradeRequirement !== undefined) {
      updateData.minGradeRequirement =
        typeof minGradeRequirement === 'string'
          ? minGradeRequirement
          : JSON.stringify(minGradeRequirement);
    }
    if (feesStructure !== undefined) {
      updateData.feesStructure =
        typeof feesStructure === 'string'
          ? feesStructure
          : JSON.stringify(feesStructure);
    }

    const updated = await prisma.programme.update({
      where: { id },
      data: updateData,
    });

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'update_programme_rules',
          entity: 'Programme',
          entityId: id,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json({
      message: 'Programme updated successfully.',
      programme: {
        ...updated,
        minGradeRequirement: JSON.parse(updated.minGradeRequirement),
        feesStructure: JSON.parse(updated.feesStructure),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('Unique constraint') || message.includes('UNIQUE constraint')) {
      return NextResponse.json(
        { error: 'Another programme already uses that code.' },
        { status: 409 }
      );
    }
    console.error('Update programme rules error:', error);
    return NextResponse.json(
      { error: 'Internal server error while updating programme requirements.' },
      { status: 500 }
    );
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
    const programme = await prisma.programme.findUnique({ where: { id } });
    if (!programme) {
      return NextResponse.json({ error: 'Programme not found.' }, { status: 404 });
    }

    const appCount = await prisma.application.count({
      where: {
        OR: [{ programmeId: id }, { secondaryProgrammeId: id }],
      },
    });

    if (appCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete ${programme.code} because ${appCount} application(s) reference it. Set it to inactive instead.`,
        },
        { status: 409 }
      );
    }

    await prisma.programme.delete({ where: { id } });

    try {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'delete_programme',
          entity: 'Programme',
          entityId: id,
        },
      });
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete programme error:', error);
    return NextResponse.json(
      { error: 'Internal server error while deleting programme.' },
      { status: 500 }
    );
  }
}

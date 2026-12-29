/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { insensitiveContains, prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'admissions_officer' && user.role !== 'admin' && user.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const programmeId = searchParams.get('programmeId');
    const search = searchParams.get('search');
    
    // Server-side pagination parameters (validated & clamped)
    const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
    const rawLimit = Number.parseInt(searchParams.get('limit') || '10', 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 10;
    const skip = (page - 1) * limit;

    const whereClause: any = {};

    if (status && status !== 'All') {
      whereClause.status = status;
    }

    if (programmeId && programmeId !== 'All') {
      whereClause.programmeId = programmeId;
    }

    if (search) {
      whereClause.OR = [
        { user: { fullName: insensitiveContains(search) } },
        { kcseIndexNo: insensitiveContains(search) },
        { user: { email: insensitiveContains(search) } },
      ];
    }

    // Get total matching count for pagination metadata
    const total = await prisma.application.count({
      where: whereClause,
    });

    const applications = await prisma.application.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
        programme: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        documents: true,
      },
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    });

    const formatted = applications.map((app) => ({
      ...app,
      personalDetails: JSON.parse(app.personalDetails || '{}'),
      subjectGrades: JSON.parse(app.subjectGrades || '{}'),
      eligibilityResult: app.eligibilityResult ? JSON.parse(app.eligibilityResult) : null,
    }));

    return NextResponse.json({ 
      applications: formatted,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      }
    });
  } catch (error: any) {
    console.error('Admin fetch applications error:', error);
    return NextResponse.json(
      { error: 'Internal server error while fetching admin queue.' },
      { status: 500 }
    );
  }
}


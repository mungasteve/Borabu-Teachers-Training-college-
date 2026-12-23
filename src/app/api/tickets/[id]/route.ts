/**
 * Security: CSRF Protected
 * All state-changing requests (POST, PUT, PATCH, DELETE) to this route are verified
 * against Origin, Referer, and Sec-Fetch-Site headers via middleware (src/middleware.ts)
 * and CSRF validation engine (src/lib/security.ts).
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, sanitizeString } from '@/lib/security';

const STAFF_ROLES = ['admissions_officer', 'admin', 'super_admin'];

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        messages: {
          include: {
            sender: {
              select: {
                fullName: true,
                role: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
    }

    // Authorization: User must be either the ticket owner or authorized staff
    if (ticket.userId !== user.id && !STAFF_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    return NextResponse.json({ ticket });
  } catch (error: any) {
    console.error('Fetch ticket detail error:', error);
    return NextResponse.json(
      { error: 'Internal server error while fetching support ticket.' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const rl = checkRateLimit(req, { limit: 20, windowMs: 60 * 1000, keyPrefix: 'ticket-reply' });
    if (!rl.allowed && rl.errorResponse) {
      return rl.errorResponse;
    }

    const { id } = await params;
    const body = await req.json();
    const { message: rawMessage } = body ?? {};
    const message = sanitizeString(rawMessage).slice(0, 4000);

    if (!message) {
      return NextResponse.json({ error: 'Message content cannot be empty.' }, { status: 400 });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
    }

    // Authorization
    if (ticket.userId !== user.id && !STAFF_ROLES.includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    // If ticket is resolved, re-open it if the applicant replies, or just allow posting
    const updatedStatus = ticket.status === 'resolved' && user.role === 'applicant' ? 'open' : ticket.status;

    const [ticketMessage] = await prisma.$transaction([
      prisma.ticketMessage.create({
        data: {
          ticketId: id,
          senderId: user.id,
          message: message.trim(),
        },
        include: {
          sender: {
            select: {
              fullName: true,
              role: true,
            },
          },
        },
      }),
      prisma.ticket.update({
        where: { id },
        data: { 
          status: updatedStatus,
          updatedAt: new Date(),
        },
      }),
    ]);

    return NextResponse.json({
      message: 'Reply message posted successfully.',
      ticketMessage,
    }, { status: 201 });
  } catch (error: any) {
    console.error('Add ticket reply error:', error);
    return NextResponse.json(
      { error: 'Internal server error while replying to support ticket.' },
      { status: 500 }
    );
  }
}

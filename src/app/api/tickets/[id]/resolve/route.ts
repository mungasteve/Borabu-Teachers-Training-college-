import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(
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
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
    }

    // Authorization: User must be either the owner or authorized staff
    const staffRoles = ['admissions_officer', 'admin', 'super_admin'];
    if (ticket.userId !== user.id && !staffRoles.includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id },
      data: {
        status: 'resolved',
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      message: 'Support ticket marked as resolved.',
      ticket: updatedTicket,
    });
  } catch (error: any) {
    console.error('Resolve ticket error:', error);
    return NextResponse.json(
      { error: 'Internal server error while resolving ticket.' },
      { status: 500 }
    );
  }
}

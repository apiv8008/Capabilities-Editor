import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json([], { status: 401 });
  }

  // PMs see only their assigned departments; editors see all
  const where = user.role === 'pm' ? { pmId: user.id } : {};

  const departments = await prisma.department.findMany({
    where,
    include: { edition: { select: { id: true, name: true } } },
    orderBy: [{ edition: { name: 'asc' } }, { name: 'asc' }],
  });

  return NextResponse.json(departments);
}

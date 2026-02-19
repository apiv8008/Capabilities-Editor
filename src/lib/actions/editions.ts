'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireEditorRole } from '@/lib/authorization';
import type { EditionStatus } from '@/lib/constants';

export async function createEdition(name: string, description?: string) {
  const user = await requireAuth();
  requireEditorRole(user.role);

  const edition = await prisma.edition.create({
    data: {
      name,
      description: description || '',
    },
  });

  revalidatePath('/');
  revalidatePath('/editions');
  return edition;
}

export async function updateEdition(editionId: string, data: { name?: string; description?: string }) {
  const user = await requireAuth();
  requireEditorRole(user.role);

  const edition = await prisma.edition.findUnique({ where: { id: editionId } });
  if (!edition) throw new Error('Edition not found');

  await prisma.edition.update({
    where: { id: editionId },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
    },
  });

  revalidatePath(`/editions/${editionId}`);
}

export async function changeEditionStatus(editionId: string, newStatus: EditionStatus) {
  const user = await requireAuth();
  requireEditorRole(user.role);

  const edition = await prisma.edition.findUnique({ where: { id: editionId } });
  if (!edition) throw new Error('Edition not found');

  const oldStatus = edition.status;

  await prisma.$transaction([
    prisma.edition.update({
      where: { id: editionId },
      data: { status: newStatus },
    }),
    prisma.activityEvent.create({
      data: {
        editionId,
        userId: user.id,
        action: 'status_changed',
        details: `Edition status changed from ${oldStatus} to ${newStatus}`,
      },
    }),
  ]);

  revalidatePath(`/editions/${editionId}`);
  revalidatePath('/');
}

'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireEditorRole } from '@/lib/authorization';

export async function createDepartment(editionId: string, name: string, sortOrder?: number) {
  const user = await requireAuth();
  requireEditorRole(user.role);

  const edition = await prisma.edition.findUnique({ where: { id: editionId } });
  if (!edition) throw new Error('Edition not found');

  const department = await prisma.department.create({
    data: {
      name,
      editionId,
      sortOrder: sortOrder ?? 0,
    },
  });

  revalidatePath(`/editions/${editionId}`);
  revalidatePath('/');
  return department;
}

export async function updateDepartment(departmentId: string, data: { name?: string; sortOrder?: number }) {
  const user = await requireAuth();
  requireEditorRole(user.role);

  const department = await prisma.department.findUnique({ where: { id: departmentId } });
  if (!department) throw new Error('Department not found');

  await prisma.department.update({
    where: { id: departmentId },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
    },
  });

  revalidatePath(`/editions/${department.editionId}`);
}

export async function assignPM(departmentId: string, pmId: string) {
  const user = await requireAuth();
  requireEditorRole(user.role);

  const department = await prisma.department.findUnique({ where: { id: departmentId } });
  if (!department) throw new Error('Department not found');

  const pmUser = await prisma.user.findUnique({ where: { id: pmId } });
  if (!pmUser) throw new Error('User not found');
  if (pmUser.role !== 'pm') throw new Error('User is not a PM');

  // Application-level validation: PM can only be assigned to one department per edition
  const existingAssignment = await prisma.department.findFirst({
    where: {
      editionId: department.editionId,
      pmId: pmId,
      id: { not: departmentId },
    },
  });
  if (existingAssignment) {
    throw new Error(
      `This PM is already assigned to department "${existingAssignment.name}" in this edition`
    );
  }

  await prisma.department.update({
    where: { id: departmentId },
    data: { pmId },
  });

  revalidatePath(`/editions/${department.editionId}`);
}

export async function removePM(departmentId: string) {
  const user = await requireAuth();
  requireEditorRole(user.role);

  const department = await prisma.department.findUnique({ where: { id: departmentId } });
  if (!department) throw new Error('Department not found');

  await prisma.department.update({
    where: { id: departmentId },
    data: { pmId: null },
  });

  revalidatePath(`/editions/${department.editionId}`);
}

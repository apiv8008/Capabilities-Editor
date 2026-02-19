'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOwnershipOrEditor } from '@/lib/authorization';
import { reviewerAssignedMessage, projectApprovedMessage } from '@/lib/slack';

export async function assignReviewer(projectId: string, reviewerId: string) {
  const user = await requireAuth();

  const [reviewer, project] = await Promise.all([
    prisma.user.findUnique({ where: { id: reviewerId } }),
    prisma.project.findUnique({ where: { id: projectId }, select: { id: true, title: true, ownerId: true } }),
  ]);

  if (!reviewer || !project) throw new Error('Not found');

  requireOwnershipOrEditor(user.id, project.ownerId, user.role);

  await prisma.$transaction([
    prisma.reviewAssignment.upsert({
      where: { projectId_reviewerId: { projectId, reviewerId } },
      create: { projectId, reviewerId },
      update: { status: 'pending', comment: null, decidedAt: null },
    }),
    prisma.activityEvent.create({
      data: {
        projectId,
        userId: user.id,
        action: 'reviewer_assigned',
        details: `${reviewer.name} assigned as reviewer`,
      },
    }),
  ]);

  reviewerAssignedMessage(project.title, projectId, reviewer.name, user.name);
  revalidatePath(`/projects/${projectId}`);
}

export async function removeReviewer(projectId: string, reviewerId: string) {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  });
  if (!project) throw new Error('Project not found');

  requireOwnershipOrEditor(user.id, project.ownerId, user.role);

  await prisma.reviewAssignment.delete({
    where: { projectId_reviewerId: { projectId, reviewerId } },
  });
  revalidatePath(`/projects/${projectId}`);
}

export async function submitReview(projectId: string, status: 'approved' | 'changes_requested', comment?: string) {
  const user = await requireAuth();

  const assignment = await prisma.reviewAssignment.findUnique({
    where: { projectId_reviewerId: { projectId, reviewerId: user.id } },
  });
  if (!assignment) throw new Error('You are not a reviewer for this project');

  await prisma.$transaction([
    prisma.reviewAssignment.update({
      where: { id: assignment.id },
      data: { status, comment: comment || null, decidedAt: new Date() },
    }),
    prisma.activityEvent.create({
      data: {
        projectId,
        userId: user.id,
        action: status === 'approved' ? 'approved' : 'changes_requested',
        details: status === 'approved'
          ? `${user.name} approved`
          : `${user.name} requested changes${comment ? `: ${comment}` : ''}`,
      },
    }),
  ]);

  // If changes requested, move back to draft
  if (status === 'changes_requested') {
    await prisma.$transaction([
      prisma.project.update({
        where: { id: projectId },
        data: { status: 'draft' },
      }),
      prisma.activityEvent.create({
        data: {
          projectId,
          userId: user.id,
          action: 'status_changed',
          details: 'Status changed to Draft (changes requested)',
        },
      }),
    ]);
  }

  // Check if all reviewers approved
  if (status === 'approved') {
    const allAssignments = await prisma.reviewAssignment.findMany({
      where: { projectId },
    });
    const allApproved = allAssignments.every((a) => a.status === 'approved');
    if (allApproved) {
      const project = await prisma.project.findUnique({ where: { id: projectId } });
      if (project) {
        projectApprovedMessage(project.title, projectId);
      }
    }
  }

  revalidatePath(`/projects/${projectId}`);
}

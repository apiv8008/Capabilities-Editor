'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOwnershipOrEditor } from '@/lib/authorization';
import { reviewerAssignedMessage, postApprovedMessage } from '@/lib/slack';

export async function assignReviewer(postId: string, reviewerId: string) {
  const user = await requireAuth();

  const [reviewer, post] = await Promise.all([
    prisma.user.findUnique({ where: { id: reviewerId } }),
    prisma.post.findUnique({ where: { id: postId }, select: { id: true, title: true, ownerId: true } }),
  ]);

  if (!reviewer || !post) throw new Error('Not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  await prisma.$transaction([
    prisma.reviewAssignment.upsert({
      where: { postId_reviewerId: { postId, reviewerId } },
      create: { postId, reviewerId },
      update: { status: 'pending', comment: null, decidedAt: null },
    }),
    prisma.activityEvent.create({
      data: {
        postId,
        userId: user.id,
        action: 'reviewer_assigned',
        details: `${reviewer.name} assigned as reviewer`,
      },
    }),
  ]);

  reviewerAssignedMessage(post.title, postId, reviewer.name, user.name);
  revalidatePath(`/posts/${postId}`);
}

export async function removeReviewer(postId: string, reviewerId: string) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { ownerId: true },
  });
  if (!post) throw new Error('Post not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  await prisma.reviewAssignment.delete({
    where: { postId_reviewerId: { postId, reviewerId } },
  });
  revalidatePath(`/posts/${postId}`);
}

export async function submitReview(postId: string, status: 'approved' | 'changes_requested', comment?: string) {
  const user = await requireAuth();

  const assignment = await prisma.reviewAssignment.findUnique({
    where: { postId_reviewerId: { postId, reviewerId: user.id } },
  });
  if (!assignment) throw new Error('You are not a reviewer for this post');

  await prisma.$transaction([
    prisma.reviewAssignment.update({
      where: { id: assignment.id },
      data: { status, comment: comment || null, decidedAt: new Date() },
    }),
    prisma.activityEvent.create({
      data: {
        postId,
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
      prisma.post.update({
        where: { id: postId },
        data: { status: 'draft' },
      }),
      prisma.activityEvent.create({
        data: {
          postId,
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
      where: { postId },
    });
    const allApproved = allAssignments.every((a) => a.status === 'approved');
    if (allApproved) {
      const post = await prisma.post.findUnique({ where: { id: postId } });
      if (post) {
        postApprovedMessage(post.title, postId);
      }
    }
  }

  revalidatePath(`/posts/${postId}`);
}

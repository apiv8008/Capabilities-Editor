'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

export async function createInlineComment(data: {
  projectId: string;
  sectionId: string;
  content: string;
  anchorText: string;
}): Promise<string> {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({
    where: { id: data.projectId },
    select: { id: true },
  });
  if (!project) throw new Error('Project not found');

  const [comment] = await prisma.$transaction([
    prisma.inlineComment.create({
      data: {
        content: data.content,
        anchorText: data.anchorText,
        projectId: data.projectId,
        sectionId: data.sectionId,
        authorId: user.id,
      },
    }),
    prisma.activityEvent.create({
      data: {
        projectId: data.projectId,
        userId: user.id,
        action: 'comment_added',
        details: `Inline comment on: "${data.anchorText.slice(0, 50)}"`,
      },
    }),
  ]);

  revalidatePath(`/projects/${data.projectId}`);
  return comment.id;
}

export async function resolveInlineComment(commentId: string): Promise<void> {
  const user = await requireAuth();

  const comment = await prisma.inlineComment.findUnique({
    where: { id: commentId },
    select: { authorId: true, projectId: true },
  });
  if (!comment) throw new Error('Inline comment not found');

  if (comment.authorId !== user.id) {
    throw new Error('Only the comment author can resolve this comment');
  }

  await prisma.$transaction([
    prisma.inlineComment.update({
      where: { id: commentId },
      data: { resolved: true },
    }),
    prisma.activityEvent.create({
      data: {
        projectId: comment.projectId,
        userId: user.id,
        action: 'comment_resolved',
        details: 'Inline comment resolved',
      },
    }),
  ]);

  revalidatePath(`/projects/${comment.projectId}`);
}

export async function reopenInlineComment(commentId: string): Promise<void> {
  const user = await requireAuth();

  const comment = await prisma.inlineComment.findUnique({
    where: { id: commentId },
    select: { projectId: true },
  });
  if (!comment) throw new Error('Inline comment not found');

  await prisma.$transaction([
    prisma.inlineComment.update({
      where: { id: commentId },
      data: { resolved: false },
    }),
    prisma.activityEvent.create({
      data: {
        projectId: comment.projectId,
        userId: user.id,
        action: 'comment_reopened',
        details: 'Inline comment re-opened',
      },
    }),
  ]);

  revalidatePath(`/projects/${comment.projectId}`);
}

export async function addInlineCommentReply(data: {
  inlineCommentId: string;
  content: string;
}): Promise<void> {
  const user = await requireAuth();

  const comment = await prisma.inlineComment.findUnique({
    where: { id: data.inlineCommentId },
    select: { projectId: true },
  });
  if (!comment) throw new Error('Inline comment not found');

  await prisma.$transaction([
    prisma.inlineCommentReply.create({
      data: {
        content: data.content,
        inlineCommentId: data.inlineCommentId,
        authorId: user.id,
      },
    }),
    prisma.activityEvent.create({
      data: {
        projectId: comment.projectId,
        userId: user.id,
        action: 'comment_added',
        details: `Reply: "${data.content.slice(0, 100)}"`,
      },
    }),
  ]);

  revalidatePath(`/projects/${comment.projectId}`);
}

'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOwnershipOrEditor } from '@/lib/authorization';
import { commentAddedMessage } from '@/lib/slack';

export async function addComment(projectId: string, content: string, sectionId?: string) {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new Error('Project not found');

  await prisma.$transaction([
    prisma.comment.create({
      data: {
        content,
        projectId,
        authorId: user.id,
        ...(sectionId && { sectionId }),
      },
    }),
    prisma.activityEvent.create({
      data: {
        projectId,
        userId: user.id,
        action: 'comment_added',
        details: `Comment: "${content.slice(0, 100)}"`,
      },
    }),
  ]);

  // Notify via Slack if project is in review
  if (project.status === 'pm_review' || project.status === 'editor_review') {
    commentAddedMessage(project.title, projectId, user.name, content);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function deleteComment(commentId: string) {
  const user = await requireAuth();

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { authorId: true, projectId: true },
  });
  if (!comment) throw new Error('Comment not found');

  requireOwnershipOrEditor(user.id, comment.authorId, user.role);

  await prisma.comment.delete({ where: { id: commentId } });
  revalidatePath(`/projects/${comment.projectId}`);
}

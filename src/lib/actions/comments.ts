'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOwnershipOrEditor } from '@/lib/authorization';
import { commentAddedMessage } from '@/lib/slack';

export async function addComment(postId: string, content: string, sectionId?: string) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) throw new Error('Post not found');

  await prisma.$transaction([
    prisma.comment.create({
      data: {
        content,
        postId,
        authorId: user.id,
        ...(sectionId && { sectionId }),
      },
    }),
    prisma.activityEvent.create({
      data: {
        postId,
        userId: user.id,
        action: 'comment_added',
        details: `Comment: "${content.slice(0, 100)}"`,
      },
    }),
  ]);

  // Notify via Slack if post is in review
  if (post.status === 'in_review') {
    commentAddedMessage(post.title, postId, user.name, content);
  }

  revalidatePath(`/posts/${postId}`);
}

export async function deleteComment(commentId: string) {
  const user = await requireAuth();

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { authorId: true, postId: true },
  });
  if (!comment) throw new Error('Comment not found');

  requireOwnershipOrEditor(user.id, comment.authorId, user.role);

  await prisma.comment.delete({ where: { id: commentId } });
  revalidatePath(`/posts/${comment.postId}`);
}

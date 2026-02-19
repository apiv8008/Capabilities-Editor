'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOwnershipOrEditor } from '@/lib/authorization';
import { DEFAULT_SECTIONS } from '@/lib/constants';
import { postCreatedMessage, statusChangedMessage } from '@/lib/slack';
import type { PostStatus } from '@/lib/constants';

export async function createPost(formData: FormData) {
  const user = await requireAuth();

  const title = formData.get('title') as string;
  const templateId = formData.get('templateId') as string | null;

  let sections = DEFAULT_SECTIONS;

  if (templateId) {
    const template = await prisma.template.findUnique({ where: { id: templateId } });
    if (template) {
      sections = JSON.parse(template.sections);
    }
  }

  const post = await prisma.post.create({
    data: {
      title: title || 'Untitled Post',
      ownerId: user.id,
      sections: {
        create: sections.map((s: { heading: string; placeholder?: string }, i: number) => ({
          heading: s.heading,
          content: s.placeholder || '',
          sortOrder: i,
        })),
      },
      activityEvents: {
        create: {
          action: 'created',
          details: 'Post created',
          userId: user.id,
        },
      },
    },
    include: { owner: true },
  });

  postCreatedMessage(post.title, post.id, post.owner.name);
  redirect(`/posts/${post.id}`);
}

export async function updatePost(postId: string, data: {
  title?: string;
  summary?: string;
  category?: string;
  tags?: string;
  targetPublishDate?: string | null;
}) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { ownerId: true },
  });
  if (!post) throw new Error('Post not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  await prisma.post.update({
    where: { id: postId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.summary !== undefined && { summary: data.summary }),
      ...(data.category !== undefined && { category: data.category }),
      ...(data.tags !== undefined && { tags: data.tags }),
      ...(data.targetPublishDate !== undefined && {
        targetPublishDate: data.targetPublishDate ? new Date(data.targetPublishDate) : null,
      }),
    },
  });

  revalidatePath(`/posts/${postId}`);
}

export async function updateSection(sectionId: string, content: string) {
  const user = await requireAuth();

  const section = await prisma.postSection.findUnique({
    where: { id: sectionId },
    select: { postId: true, post: { select: { ownerId: true } } },
  });
  if (!section) throw new Error('Section not found');

  requireOwnershipOrEditor(user.id, section.post.ownerId, user.role);

  await prisma.postSection.update({
    where: { id: sectionId },
    data: { content },
  });
  revalidatePath(`/posts/${section.postId}`);
}

export async function savePost(postId: string) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: { sections: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!post) throw new Error('Post not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  const snapshot = JSON.stringify({
    title: post.title,
    summary: post.summary,
    category: post.category,
    tags: post.tags,
    status: post.status,
    sections: post.sections.map((s) => ({
      heading: s.heading,
      content: s.content,
    })),
  });

  await prisma.$transaction([
    prisma.revision.create({
      data: { postId, snapshot },
    }),
    prisma.activityEvent.create({
      data: {
        postId,
        userId: user.id,
        action: 'saved',
        details: 'Post saved (revision created)',
      },
    }),
  ]);

  revalidatePath(`/posts/${postId}`);
}

export async function changeStatus(postId: string, newStatus: PostStatus) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: { reviewAssignments: true },
  });
  if (!post) throw new Error('Post not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  const oldStatus = post.status;

  // If moving to approved, check all reviewers approved
  if (newStatus === 'approved') {
    const allApproved =
      post.reviewAssignments.length > 0 &&
      post.reviewAssignments.every((r) => r.status === 'approved');
    if (!allApproved) {
      throw new Error('All reviewers must approve before moving to Approved');
    }
  }

  await prisma.$transaction([
    prisma.post.update({
      where: { id: postId },
      data: { status: newStatus },
    }),
    prisma.activityEvent.create({
      data: {
        postId,
        userId: user.id,
        action: 'status_changed',
        details: `Status changed from ${oldStatus} to ${newStatus}`,
      },
    }),
  ]);

  statusChangedMessage(post.title, postId, oldStatus, newStatus, user.name);
  revalidatePath(`/posts/${postId}`);
}

export async function duplicatePost(postId: string) {
  const user = await requireAuth();

  const original = await prisma.post.findUnique({
    where: { id: postId },
    include: { sections: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!original) throw new Error('Post not found');

  const newPost = await prisma.post.create({
    data: {
      title: `${original.title} (Copy)`,
      summary: original.summary,
      category: original.category,
      tags: original.tags,
      ownerId: user.id,
      sections: {
        create: original.sections.map((s) => ({
          heading: s.heading,
          content: s.content,
          sortOrder: s.sortOrder,
        })),
      },
      activityEvents: {
        create: {
          action: 'created',
          details: `Duplicated from "${original.title}"`,
          userId: user.id,
        },
      },
    },
  });

  redirect(`/posts/${newPost.id}`);
}

export async function archivePost(postId: string) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { ownerId: true },
  });
  if (!post) throw new Error('Post not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  await prisma.$transaction([
    prisma.post.update({
      where: { id: postId },
      data: { status: 'archived' },
    }),
    prisma.activityEvent.create({
      data: {
        postId,
        userId: user.id,
        action: 'status_changed',
        details: 'Post archived',
      },
    }),
  ]);

  revalidatePath('/posts');
  revalidatePath(`/posts/${postId}`);
}

export async function deletePost(postId: string) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { ownerId: true },
  });
  if (!post) throw new Error('Post not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  await prisma.post.delete({ where: { id: postId } });
  revalidatePath('/posts');
  redirect('/posts');
}

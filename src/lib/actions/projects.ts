'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOwnershipOrEditor, requireEditorRole } from '@/lib/authorization';
import { DEFAULT_SECTIONS } from '@/lib/constants';
import { projectCreatedMessage, statusChangedMessage } from '@/lib/slack';
import type { ProjectStatus } from '@/lib/constants';

export async function createProject(departmentId: string, title: string, roughNotes?: string) {
  const user = await requireAuth();

  // Verify department exists and user has access
  const department = await prisma.department.findUnique({
    where: { id: departmentId },
    select: { id: true, pmId: true },
  });
  if (!department) throw new Error('Department not found');

  // PM must be the department's PM; editors can create in any department
  if (user.role !== 'editor' && department.pmId !== user.id) {
    throw new Error('You must be the department PM or an editor to create projects here');
  }

  const project = await prisma.project.create({
    data: {
      title: title || 'Untitled Project',
      roughNotes: roughNotes || '',
      departmentId,
      ownerId: user.id,
      sections: {
        create: DEFAULT_SECTIONS.map((s, i) => ({
          heading: s.heading,
          sectionType: s.sectionType,
          content: s.placeholder || '',
          sortOrder: i,
        })),
      },
      activityEvents: {
        create: {
          action: 'created',
          details: 'Project created',
          userId: user.id,
        },
      },
    },
    include: { owner: true },
  });

  projectCreatedMessage(project.title, project.id, project.owner.name);
  redirect(`/projects/${project.id}`);
}

export async function updateProject(projectId: string, data: {
  title?: string;
  summary?: string;
  roughNotes?: string;
  targetPublishDate?: string | null;
}) {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  });
  if (!project) throw new Error('Project not found');

  requireOwnershipOrEditor(user.id, project.ownerId, user.role);

  await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.summary !== undefined && { summary: data.summary }),
      ...(data.roughNotes !== undefined && { roughNotes: data.roughNotes }),
      ...(data.targetPublishDate !== undefined && {
        targetPublishDate: data.targetPublishDate ? new Date(data.targetPublishDate) : null,
      }),
    },
  });

  revalidatePath(`/projects/${projectId}`);
}

export async function updateSection(sectionId: string, content: string) {
  const user = await requireAuth();

  const section = await prisma.projectSection.findUnique({
    where: { id: sectionId },
    select: { projectId: true, project: { select: { ownerId: true } } },
  });
  if (!section) throw new Error('Section not found');

  requireOwnershipOrEditor(user.id, section.project.ownerId, user.role);

  await prisma.projectSection.update({
    where: { id: sectionId },
    data: { content },
  });
  revalidatePath(`/projects/${section.projectId}`);
}

export async function saveProject(projectId: string) {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { sections: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!project) throw new Error('Project not found');

  requireOwnershipOrEditor(user.id, project.ownerId, user.role);

  const snapshot = JSON.stringify({
    title: project.title,
    summary: project.summary,
    roughNotes: project.roughNotes,
    status: project.status,
    sections: project.sections.map((s) => ({
      heading: s.heading,
      sectionType: s.sectionType,
      content: s.content,
    })),
  });

  await prisma.$transaction([
    prisma.revision.create({
      data: { projectId, snapshot },
    }),
    prisma.activityEvent.create({
      data: {
        projectId,
        userId: user.id,
        action: 'saved',
        details: 'Project saved (revision created)',
      },
    }),
  ]);

  revalidatePath(`/projects/${projectId}`);
}

export async function changeProjectStatus(projectId: string, newStatus: ProjectStatus) {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, title: true, ownerId: true, status: true },
  });
  if (!project) throw new Error('Project not found');

  requireOwnershipOrEditor(user.id, project.ownerId, user.role);

  const oldStatus = project.status;

  // Free movement: all transitions allowed (informational labels, not enforced gates)
  await prisma.$transaction([
    prisma.project.update({
      where: { id: projectId },
      data: { status: newStatus },
    }),
    prisma.activityEvent.create({
      data: {
        projectId,
        userId: user.id,
        action: 'status_changed',
        details: `Status changed from ${oldStatus} to ${newStatus}`,
      },
    }),
  ]);

  statusChangedMessage(project.title, projectId, oldStatus, newStatus, user.name);
  revalidatePath(`/projects/${projectId}`);
}

export async function duplicateProject(projectId: string) {
  const user = await requireAuth();

  const original = await prisma.project.findUnique({
    where: { id: projectId },
    include: { sections: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!original) throw new Error('Project not found');

  const newProject = await prisma.project.create({
    data: {
      title: `${original.title} (Copy)`,
      summary: original.summary,
      roughNotes: original.roughNotes,
      departmentId: original.departmentId,
      ownerId: user.id,
      sections: {
        create: original.sections.map((s) => ({
          heading: s.heading,
          sectionType: s.sectionType,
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

  redirect(`/projects/${newProject.id}`);
}

export async function archiveProject(projectId: string) {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  });
  if (!project) throw new Error('Project not found');

  requireOwnershipOrEditor(user.id, project.ownerId, user.role);

  await prisma.$transaction([
    prisma.project.update({
      where: { id: projectId },
      data: { status: 'archived' },
    }),
    prisma.activityEvent.create({
      data: {
        projectId,
        userId: user.id,
        action: 'status_changed',
        details: 'Project archived',
      },
    }),
  ]);

  revalidatePath('/projects');
  revalidatePath(`/projects/${projectId}`);
}

export async function deleteProject(projectId: string) {
  const user = await requireAuth();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  });
  if (!project) throw new Error('Project not found');

  requireOwnershipOrEditor(user.id, project.ownerId, user.role);

  await prisma.project.delete({ where: { id: projectId } });
  revalidatePath('/projects');
  redirect('/projects');
}

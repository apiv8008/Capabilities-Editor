import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ProjectPageClient } from '@/components/ProjectPageClient';
import { UnifiedCommentPanel } from '@/components/comments/UnifiedCommentPanel';
import { ActivityWidget } from '@/components/ActivityWidget';

export default async function ProjectPage({ params }: { params: { id: string } }) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return null;

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      owner: true,
      department: { include: { edition: true, pm: true } },
      sections: { orderBy: { sortOrder: 'asc' } },
      reviewAssignments: { include: { reviewer: true }, orderBy: { assignedAt: 'desc' } },
      comments: {
        include: { author: true, section: true },
        orderBy: { createdAt: 'asc' },
      },
      activityEvents: {
        include: { user: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      revisions: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      inlineComments: {
        include: {
          author: true,
          section: true,
          replies: {
            include: { author: true },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!project) notFound();

  const users = await prisma.user.findMany({ orderBy: { name: 'asc' } });

  const isOwner = project.ownerId === currentUser.id;
  const isReviewer = project.reviewAssignments.some((r) => r.reviewerId === currentUser.id);
  const isEditor = currentUser.role === 'editor';
  const isDepartmentPM = project.department.pmId === currentUser.id;
  const canEdit = isOwner || isEditor || isDepartmentPM;

  const myReview = project.reviewAssignments.find((r) => r.reviewerId === currentUser.id);

  const inlineComments = project.inlineComments.map((ic) => ({
    id: ic.id,
    content: ic.content,
    anchorText: ic.anchorText,
    resolved: ic.resolved,
    createdAt: ic.createdAt.toISOString(),
    sectionId: ic.sectionId,
    sectionHeading: ic.section?.heading || null,
    author: { id: ic.author.id, name: ic.author.name },
    replies: ic.replies.map((r) => ({
      id: r.id,
      content: r.content,
      createdAt: r.createdAt.toISOString(),
      author: { id: r.author.id, name: r.author.name },
    })),
  }));

  const sectionComments = project.comments.map((c) => ({
    id: c.id,
    content: c.content,
    createdAt: c.createdAt.toISOString(),
    author: { id: c.author.id, name: c.author.name },
    sectionHeading: c.section?.heading || null,
  }));

  return (
    <ProjectPageClient
      project={{
        id: project.id,
        title: project.title,
        summary: project.summary,
        roughNotes: project.roughNotes,
        status: project.status,
      }}
      sections={project.sections.map((s) => ({
        id: s.id,
        heading: s.heading,
        content: s.content,
        sortOrder: s.sortOrder,
      }))}
      canEdit={canEdit}
      currentUserId={currentUser.id}
      inlineComments={inlineComments}
      editionName={project.department.edition.name}
      departmentName={project.department.name}
      ownerName={project.owner.name}
      targetPublishDate={project.targetPublishDate?.toISOString().split('T')[0] || ''}
      reviewAssignments={project.reviewAssignments.map((r) => ({
        id: r.id,
        status: r.status,
        comment: r.comment,
        reviewer: { id: r.reviewer.id, name: r.reviewer.name },
        decidedAt: r.decidedAt?.toISOString() || null,
      }))}
      reviewAssignmentStatuses={project.reviewAssignments.map((r) => ({
        status: r.status,
      }))}
      users={users.map((u) => ({ id: u.id, name: u.name }))}
      isReviewer={isReviewer}
      myReviewStatus={myReview?.status || null}
      canManageReviewers={canEdit}
    >
      {/* Right panel — comments + activity only */}
      <div className="w-72 border-l border-stone-200 bg-white overflow-y-auto flex-shrink-0">
        <div className="p-5 space-y-5">
          <UnifiedCommentPanel
            projectId={project.id}
            sectionComments={sectionComments}
            inlineComments={inlineComments}
            sections={project.sections.map((s) => ({ id: s.id, heading: s.heading }))}
            currentUserId={currentUser.id}
          />

          <ActivityWidget
            events={project.activityEvents.map((e) => ({
              id: e.id,
              action: e.action,
              details: e.details,
              createdAt: e.createdAt.toISOString(),
              userName: e.user.name,
            }))}
          />
        </div>
      </div>
    </ProjectPageClient>
  );
}

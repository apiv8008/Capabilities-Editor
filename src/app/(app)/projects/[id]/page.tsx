import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ProjectEditor } from '@/components/ProjectEditor';
import { StatusWidget } from '@/components/StatusWidget';
import { ReviewWidget } from '@/components/ReviewWidget';
import { MetadataWidget } from '@/components/MetadataWidget';
import { UnifiedCommentPanel } from '@/components/comments/UnifiedCommentPanel';
import { ActivityWidget } from '@/components/ActivityWidget';
import { ProjectActions } from '@/components/ProjectActions';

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

  // Inline comments mapped to serializable format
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

  // Section-level comments mapped to serializable format
  const sectionComments = project.comments.map((c) => ({
    id: c.id,
    content: c.content,
    createdAt: c.createdAt.toISOString(),
    author: { id: c.author.id, name: c.author.name },
    sectionHeading: c.section?.heading || null,
  }));

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Main editor area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-8">
          {/* Department and Edition context */}
          <div className="flex items-center gap-2 mb-4 text-xs text-gray-500">
            <span>{project.department.edition.name}</span>
            <span>/</span>
            <span>{project.department.name}</span>
            {project.department.pm && (
              <>
                <span>&middot;</span>
                <span>PM: {project.department.pm.name}</span>
              </>
            )}
          </div>

          <ProjectEditor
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
          />
        </div>
      </div>

      {/* Right panel */}
      <div className="w-80 border-l border-gray-200 bg-white overflow-y-auto">
        <div className="p-4 space-y-4">
          <ProjectActions
            projectId={project.id}
            canEdit={canEdit}
          />

          <StatusWidget
            projectId={project.id}
            currentStatus={project.status}
            canEdit={canEdit}
            reviewAssignments={project.reviewAssignments.map((r) => ({
              status: r.status,
            }))}
          />

          <ReviewWidget
            projectId={project.id}
            reviewAssignments={project.reviewAssignments.map((r) => ({
              id: r.id,
              status: r.status,
              comment: r.comment,
              reviewer: { id: r.reviewer.id, name: r.reviewer.name },
              decidedAt: r.decidedAt?.toISOString() || null,
            }))}
            users={users.map((u) => ({ id: u.id, name: u.name }))}
            isReviewer={isReviewer}
            myReviewStatus={myReview?.status || null}
            canManageReviewers={canEdit}
            projectStatus={project.status}
          />

          <MetadataWidget
            projectId={project.id}
            targetPublishDate={project.targetPublishDate?.toISOString().split('T')[0] || ''}
            ownerName={project.owner.name}
            departmentName={project.department.name}
            editionName={project.department.edition.name}
            canEdit={canEdit}
          />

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
    </div>
  );
}

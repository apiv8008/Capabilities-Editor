import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { PostEditor } from '@/components/PostEditor';
import { StatusWidget } from '@/components/StatusWidget';
import { ReviewWidget } from '@/components/ReviewWidget';
import { MetadataWidget } from '@/components/MetadataWidget';
import { CommentSection } from '@/components/CommentSection';
import { ActivityWidget } from '@/components/ActivityWidget';
import { PostActions } from '@/components/PostActions';

export default async function PostPage({ params }: { params: { id: string } }) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return null;

  const post = await prisma.post.findUnique({
    where: { id: params.id },
    include: {
      owner: true,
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
    },
  });

  if (!post) notFound();

  const users = await prisma.user.findMany({ orderBy: { name: 'asc' } });

  const isOwner = post.ownerId === currentUser.id;
  const isReviewer = post.reviewAssignments.some((r) => r.reviewerId === currentUser.id);
  const isEditor = currentUser.role === 'editor';
  const canEdit = isOwner || isEditor;

  const myReview = post.reviewAssignments.find((r) => r.reviewerId === currentUser.id);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Main editor area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-8">
          <PostEditor
            post={{
              id: post.id,
              title: post.title,
              summary: post.summary,
              status: post.status,
            }}
            sections={post.sections.map((s) => ({
              id: s.id,
              heading: s.heading,
              content: s.content,
              sortOrder: s.sortOrder,
            }))}
            canEdit={canEdit}
          />

          {/* Comments */}
          <div className="mt-8 border-t border-gray-200 pt-8">
            <CommentSection
              postId={post.id}
              comments={post.comments.map((c) => ({
                id: c.id,
                content: c.content,
                createdAt: c.createdAt.toISOString(),
                author: { id: c.author.id, name: c.author.name },
                sectionHeading: c.section?.heading || null,
              }))}
              sections={post.sections.map((s) => ({ id: s.id, heading: s.heading }))}
              currentUserId={currentUser.id}
            />
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="w-80 border-l border-gray-200 bg-white overflow-y-auto">
        <div className="p-4 space-y-4">
          <PostActions
            postId={post.id}
            canEdit={canEdit}
          />

          <StatusWidget
            postId={post.id}
            currentStatus={post.status}
            canEdit={canEdit}
            reviewAssignments={post.reviewAssignments.map((r) => ({
              status: r.status,
            }))}
          />

          <ReviewWidget
            postId={post.id}
            reviewAssignments={post.reviewAssignments.map((r) => ({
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
            postStatus={post.status}
          />

          <MetadataWidget
            postId={post.id}
            category={post.category}
            tags={post.tags}
            targetPublishDate={post.targetPublishDate?.toISOString().split('T')[0] || ''}
            ownerName={post.owner.name}
            canEdit={canEdit}
          />

          <ActivityWidget
            events={post.activityEvents.map((e) => ({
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

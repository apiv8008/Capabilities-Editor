import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { STATUS_LABELS, STATUS_COLORS, CATEGORY_LABELS } from '@/lib/constants';
import type { PostStatus } from '@/lib/constants';
import { formatDistanceToNow } from 'date-fns';

export default async function PostsPage({
  searchParams,
}: {
  searchParams: { filter?: string; status?: string; category?: string };
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return null;

  const where: Record<string, unknown> = {};

  // PMs see only their own posts; editors see all
  if (currentUser.role === 'pm') {
    where.ownerId = currentUser.id;
  }

  if (searchParams.filter === 'my_drafts') {
    where.ownerId = currentUser.id;
    where.status = 'draft';
  } else if (searchParams.filter === 'in_review') {
    where.status = 'in_review';
  } else {
    if (searchParams.status) where.status = searchParams.status;
    if (searchParams.category) where.category = searchParams.category;
  }

  const posts = await prisma.post.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      owner: true,
      reviewAssignments: { include: { reviewer: true } },
      _count: { select: { comments: true } },
    },
  });

  const filterLabel = searchParams.filter === 'my_drafts'
    ? 'My Drafts'
    : searchParams.filter === 'in_review'
    ? 'In Review'
    : searchParams.status
    ? STATUS_LABELS[searchParams.status as PostStatus]
    : 'All Posts';

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{filterLabel}</h1>
          <p className="text-sm text-gray-500 mt-0.5">{posts.length} posts</p>
        </div>
        <Link href="/posts/new" className="btn-primary">
          New Post
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <FilterPill href="/posts" label="All" active={!searchParams.filter && !searchParams.status} />
        <FilterPill href="/posts?filter=my_drafts" label="My Drafts" active={searchParams.filter === 'my_drafts'} />
        <FilterPill href="/posts?status=draft" label="Draft" active={searchParams.status === 'draft'} />
        <FilterPill href="/posts?status=in_review" label="In Review" active={searchParams.status === 'in_review'} />
        <FilterPill href="/posts?status=approved" label="Approved" active={searchParams.status === 'approved'} />
        <FilterPill href="/posts?status=published" label="Published" active={searchParams.status === 'published'} />
        <FilterPill href="/posts?status=archived" label="Archived" active={searchParams.status === 'archived'} />
      </div>

      {posts.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 mb-2">No posts found</p>
          <Link href="/posts/new" className="text-sm text-brand-600 hover:underline">
            Create a new post
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/posts/${post.id}`}
              className="card block px-5 py-4 hover:border-gray-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {post.title}
                    </h3>
                    <span className={`badge ${STATUS_COLORS[post.status as PostStatus]}`}>
                      {STATUS_LABELS[post.status as PostStatus]}
                    </span>
                  </div>
                  {post.summary && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1">{post.summary}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                    <span>{post.owner.name}</span>
                    <span>&middot;</span>
                    <span>{CATEGORY_LABELS[post.category] || post.category}</span>
                    {post._count.comments > 0 && (
                      <>
                        <span>&middot;</span>
                        <span>{post._count.comments} comments</span>
                      </>
                    )}
                    <span>&middot;</span>
                    <span>Updated {formatDistanceToNow(post.updatedAt, { addSuffix: true })}</span>
                  </div>
                </div>
                {post.reviewAssignments.length > 0 && (
                  <div className="flex -space-x-1.5">
                    {post.reviewAssignments.slice(0, 3).map((ra) => (
                      <div
                        key={ra.id}
                        className="w-6 h-6 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-xs font-medium border-2 border-white"
                        title={`${ra.reviewer.name} (${ra.status})`}
                      >
                        {ra.reviewer.name.charAt(0)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterPill({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
        active
          ? 'bg-brand-100 text-brand-700'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
    >
      {label}
    </Link>
  );
}

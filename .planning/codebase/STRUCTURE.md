# Codebase Structure

**Analysis Date:** 2026-02-19

## Directory Layout

```
project-root/
├── src/                         # All application source code
│   ├── app/                     # Next.js App Router pages and layouts
│   │   ├── layout.tsx           # Root layout wrapper
│   │   ├── (app)/               # Route group for authenticated routes
│   │   │   ├── layout.tsx       # Auth layout with sidebar
│   │   │   ├── page.tsx         # Dashboard (/)
│   │   │   ├── activity/        # Activity feed page
│   │   │   ├── posts/           # Posts management
│   │   │   │   ├── page.tsx     # Posts list with filters
│   │   │   │   ├── new/         # Post creation form
│   │   │   │   └── [id]/        # Post detail
│   │   │   │       ├── page.tsx # Post editor
│   │   │   │       └── revisions/ # Revision history
│   │   │   └── templates/       # Templates browsing page
│   │   ├── api/                 # API routes
│   │   │   └── auth/            # Authentication endpoints
│   │   │       ├── login/       # POST /api/auth/login
│   │   │       ├── logout/      # POST /api/auth/logout
│   │   │       └── verify/      # POST /api/auth/verify
│   │   └── login/               # Login page (/login)
│   ├── components/              # Reusable React components
│   │   ├── PostEditor.tsx       # Main post editing component
│   │   ├── PostActions.tsx      # Post action buttons
│   │   ├── StatusWidget.tsx     # Post status selector
│   │   ├── ReviewWidget.tsx     # Review assignments UI
│   │   ├── MetadataWidget.tsx   # Post metadata editor
│   │   ├── CommentSection.tsx   # Comments section
│   │   ├── ActivityWidget.tsx   # Activity log display
│   │   ├── MarkdownPreview.tsx  # Markdown rendering
│   │   └── Sidebar.tsx          # Navigation sidebar
│   └── lib/                     # Utility functions
│       ├── actions/             # Server actions
│       │   ├── posts.ts         # Post CRUD
│       │   ├── reviews.ts       # Review CRUD
│       │   └── comments.ts      # Comment CRUD
│       ├── auth.ts              # Auth helpers
│       ├── prisma.ts            # Prisma client singleton
│       ├── constants.ts         # Post statuses, categories
│       └── slack.ts             # Slack notifications
├── prisma/                      # Prisma ORM configuration
│   └── schema.prisma            # Data model definitions
├── middleware.ts                # Request middleware (auth check)
├── next.config.js               # Next.js configuration
├── tsconfig.json                # TypeScript configuration
├── tailwind.config.ts           # Tailwind CSS configuration
├── postcss.config.js            # PostCSS configuration
├── package.json                 # Dependencies and scripts
└── .env                         # Environment variables
```

## Directory Purposes

**src/app/(app)/:**
- Purpose: Authenticated routes that require login
- Contains: Dashboard, posts list/detail, templates, activity pages
- Key files: layout.tsx (enforces auth), each page.tsx per route

**src/app/api/auth/:**
- Purpose: Authentication API endpoints
- Contains: POST handlers for login, logout, password verification
- Key files: login/route.ts, logout/route.ts, verify/route.ts

**src/app/login/:**
- Purpose: Login page (public, unauthenticated access)
- Contains: Two-step login form (password, then user selection)
- Key files: page.tsx with LoginForm client component

**src/components/:**
- Purpose: Reusable UI components
- Contains: Post editor, widgets, comment section, sidebar
- Pattern: Client components marked with 'use client' for interactivity
- Key files: PostEditor.tsx (main editing), Sidebar.tsx (navigation)

**src/lib/actions/:**
- Purpose: Server actions (mutation logic)
- Contains: All state-changing operations wrapped in 'use server'
- Key files:
  - posts.ts: createPost, updatePost, savePost, changeStatus, etc.
  - reviews.ts: assignReviewer, submitReview
  - comments.ts: addComment, deleteComment

**src/lib/:**
- Purpose: Shared utilities
- auth.ts: getCurrentUser(), getCurrentUserId(), setAuthCookies()
- prisma.ts: Singleton Prisma client
- constants.ts: Status labels, categories, default sections
- slack.ts: Slack notification functions

**prisma/:**
- Purpose: Database schema and ORM configuration
- schema.prisma: Defines User, Post, PostSection, Comment, ReviewAssignment, ActivityEvent, Revision, Template models

**middleware.ts:**
- Purpose: Request-level authentication middleware
- Redirects unauthenticated users to /login except for /login and /api/auth routes

## Key File Locations

**Entry Points:**
- src/app/layout.tsx: Root layout
- src/app/(app)/layout.tsx: Authenticated app layout
- src/app/login/page.tsx: Login page
- middleware.ts: Request-level auth

**Configuration:**
- next.config.js: Next.js build/runtime config
- tsconfig.json: TypeScript compiler options
- tailwind.config.ts: Tailwind CSS theme
- postcss.config.js: PostCSS plugins
- prisma/schema.prisma: Database schema

**Core Logic:**
- src/lib/actions/posts.ts: Post mutation logic
- src/lib/actions/reviews.ts: Review workflow logic
- src/lib/auth.ts: Authentication helpers
- src/lib/prisma.ts: Database client

**UI Components:**
- src/components/PostEditor.tsx: Main content editor
- src/components/StatusWidget.tsx: Status selector
- src/components/ReviewWidget.tsx: Review management
- src/components/CommentSection.tsx: Comments UI
- src/components/Sidebar.tsx: App navigation

## Naming Conventions

**Files:**
- Server/page components: page.tsx, layout.tsx, route.ts
- React components: PascalCase (PostEditor.tsx, Sidebar.tsx)
- Utilities/actions: camelCase (prisma.ts, auth.ts, posts.ts)
- API routes: Nested under app/api/[category]/[endpoint]/route.ts

**Directories:**
- Feature routes: kebab-case (/posts, /api/auth)
- Dynamic segments: Square brackets ([id], [id]/revisions)
- Route groups: Parentheses ((app) for authenticated routes)

**Functions:**
- Server actions: camelCase (createPost(), submitReview())
- Helper functions: camelCase (getCurrentUserId(), setAuthCookies())
- React components: PascalCase (PostEditor, Sidebar)

**Types:**
- TypeScript types: PascalCase (PostStatus, ReviewAssignment)
- Enums/constants: UPPERCASE (POST_STATUSES, STATUS_LABELS)

## Where to Add New Code

**New Page/Route:**
- Pages under (app): src/app/(app)/[feature-name]/page.tsx
- API endpoints: src/app/api/[category]/[endpoint]/route.ts
- Public pages: src/app/[page-name]/page.tsx

**New Component:**
- Reusable UI: src/components/[ComponentName].tsx
- Mark with 'use client' if it uses useState, useEffect, event handlers

**New Server Action:**
- Post-related: src/lib/actions/posts.ts
- Review-related: src/lib/actions/reviews.ts
- Comment-related: src/lib/actions/comments.ts
- New feature: Create new file src/lib/actions/[feature].ts with 'use server' at top

**New Utility/Helper:**
- Auth-related: src/lib/auth.ts
- Database: src/lib/prisma.ts
- Constants/enums: src/lib/constants.ts
- External integrations: src/lib/[service].ts (e.g., slack.ts)

**Database Models/Schema:**
- Add to prisma/schema.prisma
- Run 'npm run db:generate' to generate Prisma client
- Run 'npm run db:push' to sync schema with database

## Special Directories

**prisma/:**
- Purpose: ORM configuration and migrations
- Generated: No (schema.prisma is hand-written)
- Committed: Yes (schema.prisma and seed.ts)

**node_modules/:**
- Purpose: Installed dependencies
- Generated: Yes (from package-lock.json)
- Committed: No

**.next/:**
- Purpose: Next.js build output and cache
- Generated: Yes (from npm run build)
- Committed: No

**.planning/codebase/:**
- Purpose: GSD codebase analysis documents
- Generated: Yes (analysis output)
- Committed: Yes (documentation)

---

*Structure analysis: 2026-02-19*

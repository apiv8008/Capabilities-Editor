# External Integrations

**Analysis Date:** 2026-02-19

## APIs & External Services

**Slack:**
- Slack Incoming Webhooks - Event notifications on post creation, status changes, reviews, comments
  - SDK/Client: Native Fetch API with Slack message formatting
  - Auth: `SLACK_WEBHOOK_URL` environment variable
  - Implementation: `src/lib/slack.ts` contains webhook sender and message builders
  - Events:
    - `postCreatedMessage()` - Notifies when post is created
    - `statusChangedMessage()` - Notifies on workflow status transitions
    - `reviewerAssignedMessage()` - Notifies when reviewer assigned
    - `postApprovedMessage()` - Notifies when all reviewers approve
    - `commentAddedMessage()` - Notifies on new comments
  - Graceful fallback: if `SLACK_WEBHOOK_URL` not set, notifications log to console only

## Data Storage

**Databases:**
- SQLite (development, file-based)
  - File: `prisma/dev.db`
  - Connection: `DATABASE_URL="file:./dev.db"` (local)
  - Client: Prisma ORM @prisma/client 5.22.0
  - Connector: `prisma/schema.prisma` defines all 8 models

- PostgreSQL (production-ready)
  - Connection: `DATABASE_URL="postgresql://user:password@host:port/database"`
  - Client: Same Prisma ORM, just different provider
  - Connector: Switch provider in `prisma/schema.prisma` from "sqlite" to "postgresql"
  - Migration path: Update schema provider, update .env, run `npm run setup`

**File Storage:**
- Local filesystem only - No external file storage integration
- Post content stored as markdown strings in database
- Revision snapshots stored as JSON strings in `Revision.snapshot` column

**Caching:**
- Not detected - No Redis, Memcached, or application-level cache configuration

## Authentication & Identity

**Auth Provider:**
- Custom (in-app)
  - Implementation: Cookie-based session with password gate
  - Flow:
    1. User enters password on login page (`src/app/login/page.tsx`)
    2. Password verified via `/api/auth/verify` against `APP_PASSWORD` env var
    3. On successful password verification, user selects from available users
    4. User selection sent to `/api/auth/login` which sets auth cookies
    5. Middleware (`middleware.ts`) checks `cap_auth` cookie on all routes except `/login` and `/api/auth/*`
  - Cookie details:
    - `cap_auth` = "authenticated" (httpOnly, secure in production, 7-day max age)
    - `cap_user_id` = user ID (httpOnly, secure in production, 7-day max age)
  - Code locations:
    - `src/lib/auth.ts` - Cookie management functions (setAuthCookies, clearAuthCookies, getCurrentUser)
    - `src/app/api/auth/login/route.ts` - Sets cookies after user selection
    - `src/app/api/auth/verify/route.ts` - Verifies password and returns user list
    - `src/app/api/auth/logout/route.ts` - Clears cookies
    - `middleware.ts` - Protects all routes except login and auth endpoints

**User Management:**
- Users stored in database (`User` model in `prisma/schema.prisma`)
- Roles: admin, reviewer, author
- Seeded with 4 test users (Alice, Bob, Carol, Dave)
- No external user directory integration (LDAP, OAuth, SAML not present)

## Monitoring & Observability

**Error Tracking:**
- Not integrated - No Sentry, Rollbar, or similar service
- Errors logged to console via console.error in error handlers

**Logs:**
- Standard console.log/console.error
- Slack notifications fallback to console.log if webhook not configured
- Activity audit trail stored in database (`ActivityEvent` model)

**Database Activity:**
- Prisma Studio available via `npm run db:studio` for development inspection

## CI/CD & Deployment

**Hosting:**
- Not detected in codebase - No AWS, Vercel, Netloc, or cloud platform configuration files
- App designed to run on any Node.js host supporting Next.js 14

**CI Pipeline:**
- Not detected - No GitHub Actions, GitLab CI, or Jenkins configuration

**Build Outputs:**
- Standard Next.js build output to `.next/` directory
- Can be deployed as standalone Node.js application or serverless function

## Environment Configuration

**Required env vars:**
- `DATABASE_URL` - Database connection (default: "file:./dev.db")
- `APP_PASSWORD` - Login password (default: "demo")
- `APP_URL` - Base URL for notification links (default: "http://localhost:3000")

**Optional env vars:**
- `SLACK_WEBHOOK_URL` - Slack incoming webhook (default: empty; notifications silenced if not set)

**Secrets location:**
- `.env` file (local development, git-ignored)
- Production: Should be managed via hosting platform environment variables

## Webhooks & Callbacks

**Incoming:**
- None detected - This app does not expose webhook endpoints for external services

**Outgoing:**
- Slack Incoming Webhooks (via `src/lib/slack.ts`)
  - Triggered on post lifecycle events (create, status change, review, approval, comment)
  - Uses native Fetch API to POST JSON to `SLACK_WEBHOOK_URL`
  - Message format: Slack Block Kit with mrkdwn text and clickable links to post editor
  - Graceful degradation: logs message to console if webhook fails or not configured

## Data Models & Database Schema

**Core Models (in `prisma/schema.prisma`):**

- **User** - App users with roles (admin, reviewer, author)
  - Relations: creates posts, writes comments, assigned as reviewer, generates activity events

- **Post** - Main content entity (capabilities announcement)
  - Fields: title, summary, category, tags, status, targetPublishDate, templateId
  - Status flow: draft → in_review → approved → scheduled → published → archived
  - Relations: has owner (User), sections, comments, reviews, activity trail, revisions

- **PostSection** - Structured content within post (Problem, What Changed, Impact, etc.)
  - Fields: heading, content (markdown), sortOrder
  - Relations: belongs to Post, has section-level comments

- **Comment** - Discussion threads
  - Can be post-level or section-level
  - Relations: belongs to Post and optional PostSection, has Author (User)

- **ReviewAssignment** - Tracks who reviews each post
  - Fields: status (pending/approved/changes_requested), comment, assignedAt, decidedAt
  - Relations: links Post to Reviewer (User)
  - Constraint: unique pair of (postId, reviewerId)

- **ActivityEvent** - Complete audit trail
  - Actions tracked: created, status_changed, comment_added, reviewer_assigned, approved, changes_requested, saved
  - Relations: belongs to Post and User

- **Revision** - Version snapshots for revision history
  - Stores full JSON snapshot of post + sections at save time
  - Relations: belongs to Post

- **Template** - Reusable post structures
  - Fields: name, description, category, sections (JSON array)
  - Seeded with 3 templates: Standard Capabilities Post, Technical Release Notes, Quick Win

---

*Integration audit: 2026-02-19*

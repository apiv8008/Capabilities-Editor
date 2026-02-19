# Technology Stack — Additive Libraries

**Project:** Capabilities Newsletter Production Workspace (Milestone 2)
**Researched:** 2026-02-19
**Scope:** Libraries to ADD to existing Next.js 14 + Prisma 5.22 + Tailwind + React 18 stack
**Note:** All tools below are net-new additions. Do not re-evaluate the existing core stack.

---

## Existing Stack (Do Not Re-evaluate)

| Package | Version | Status |
|---------|---------|--------|
| next | 14.2.0 | Locked |
| react / react-dom | 18.3.0 | Locked |
| prisma / @prisma/client | 5.22.0 | Locked |
| tailwindcss | 3.4.4 | Locked |
| typescript | 5.5.0 | Locked |
| date-fns | 3.6.0 | Locked |

---

## Additions by Capability

### 1. Rich Text Editor (Inline Commenting + Newsletter Editing)

**Recommendation: Tiptap v2 (prosemirror-based)**

The existing editor is custom-built with markdown strings stored per PostSection. Tiptap is the only practical choice for this stack because:

- It is React-first and integrates cleanly into Next.js without SSR conflicts (components wrapped in `'use client'`)
- It supports custom marks natively, which is the foundation for inline comment annotations (highlight a range → store a mark with commentId metadata → render comment thread anchored to that mark)
- Its extension model means new capabilities are additive, not rewrites
- Slate.js is an alternative but has a more unstable API and weaker mark/decoration support for comment anchoring
- Quill v2 is too opinionated about DOM structure to annotate arbitrary ranges reliably

**Why not a simpler approach (contentEditable + custom):** The existing PostSection content is markdown strings. Switching to Tiptap's JSON document model enables inline comment anchoring (you store the anchor position in the document as a custom mark), which is impossible to do reliably with plain markdown strings.

| Package | Version (as of Aug 2025) | Purpose | Confidence |
|---------|--------------------------|---------|------------|
| `@tiptap/react` | ^2.4.0 | Core React integration | HIGH |
| `@tiptap/pm` | ^2.4.0 | ProseMirror peer deps (required) | HIGH |
| `@tiptap/starter-kit` | ^2.4.0 | Bold, italic, lists, headings, history | HIGH |
| `@tiptap/extension-highlight` | ^2.4.0 | Text highlight used as comment anchor marks | HIGH |
| `@tiptap/extension-typography` | ^2.4.0 | Smart quotes, em-dashes for editorial content | HIGH |
| `@tiptap/extension-character-count` | ^2.4.0 | Word/char count per section | HIGH |
| `@tiptap/extension-placeholder` | ^2.4.0 | Section placeholder text | HIGH |
| `@tiptap/extension-link` | ^2.4.0 | Hyperlinks in newsletter content | HIGH |

**Version note:** Verify exact patch versions against https://www.npmjs.com/package/@tiptap/react at implementation time. Tiptap releases frequently. All packages must be pinned to the same minor version.

**Implementation pattern for inline comments:**

```typescript
// Custom mark extension for comment anchors
import { Mark } from '@tiptap/core';

const CommentMark = Mark.create({
  name: 'commentMark',
  addAttributes() {
    return { commentId: { default: null } };
  },
  parseHTML() {
    return [{ tag: 'span[data-comment-id]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', { 'data-comment-id': HTMLAttributes.commentId, class: 'comment-highlight' }, 0];
  },
});
```

Store Tiptap's JSON output (not HTML) in the database. The existing `PostSection.content` column (currently markdown string) needs a migration to accommodate JSON. Markdown export can be derived from JSON via `@tiptap/extension-markdown` (see Exports section).

---

### 2. SSO Authentication (Azure AD / Okta)

**Recommendation: NextAuth.js v4 (auth.js)**

The existing auth system is a cookie-based password gate (`APP_PASSWORD` env var). It needs to be replaced — not extended — with SSO. NextAuth.js is the canonical solution for Next.js authentication.

**Why NextAuth.js v4, not v5 (beta):**
- NextAuth.js v5 (Auth.js) was in beta as of August 2025 and targets Next.js App Router natively
- v5 has breaking API changes from v4 and provider configs differ
- v4 is production-stable and has extensive documentation for both Azure AD and Okta
- For an internal tool with a small user base, v4's stability outweighs v5's architectural improvements
- **Revisit v5 if implementing after late 2025** — it may have reached stable by then

**Why not Clerk or Auth0:**
- Both are hosted services with per-seat pricing; this is an internal tool
- Azure AD / Okta are already in the company's identity infrastructure; adding a third party is unnecessary
- NextAuth.js talks directly to the OIDC endpoints of Azure AD and Okta

| Package | Version | Purpose | Confidence |
|---------|---------|---------|------------|
| `next-auth` | ^4.24.7 | SSO session management, Azure AD / Okta providers | HIGH |
| `@auth/prisma-adapter` | ^1.6.0 | Stores sessions and users in existing Prisma DB | HIGH |

**Implementation pattern:**

```typescript
// src/app/api/auth/[...nextauth]/route.ts
import NextAuth from 'next-auth';
import AzureADProvider from 'next-auth/providers/azure-ad';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';

const handler = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    AzureADProvider({
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      tenantId: process.env.AZURE_AD_TENANT_ID!,
    }),
  ],
  callbacks: {
    session: async ({ session, user }) => ({
      ...session,
      user: { ...session.user, id: user.id, role: user.role },
    }),
  },
});

export { handler as GET, handler as POST };
```

**Schema additions required (Prisma):** NextAuth with Prisma adapter requires `Account`, `Session`, `VerificationToken` models. These must be added to `prisma/schema.prisma`. The existing `User` model must gain `emailVerified DateTime?` and `image String?` fields as required by the adapter.

**Okta vs Azure AD:** Both work with the same NextAuth provider pattern. Azure AD uses `next-auth/providers/azure-ad`; Okta uses `next-auth/providers/okta`. If the company uses both, configure both providers — NextAuth supports multiple providers simultaneously. Decision on which to use should be confirmed with the IT/identity team.

**Migration from existing password auth:**
- Remove: `src/app/api/auth/login/route.ts`, `src/app/api/auth/verify/route.ts`, `APP_PASSWORD` env var
- Replace: Cookie-based `cap_auth` / `cap_user_id` with NextAuth session management
- Keep: `getCurrentUser()` helper but rewrite to use NextAuth `getServerSession()`
- Keep: `middleware.ts` but rewrite to use NextAuth's built-in middleware

---

### 3. Jira Integration

**Recommendation: Direct Jira REST API v3 (no SDK)**

Jira has an official `@atlassianlabs/jira-js` SDK but it is heavyweight and adds significant bundle size for what are essentially a few fetch calls. The Jira REST API v3 is stable, well-documented, and straightforward to call directly. The integration surface is narrow (read epic, read linked issues), so a thin wrapper is the right choice.

**Why not `jira-client` npm package:**
- The popular `jira-client` package is unmaintained (last publish 2022)
- It targets Jira Server API v2, not Jira Cloud API v3
- Direct fetch calls with a typed wrapper are more reliable and easier to maintain

| Package | Version | Purpose | Confidence |
|---------|---------|---------|------------|
| `zod` | ^3.23.0 | Validate and type Jira API responses at runtime | HIGH |

No npm client is needed beyond `zod` for response validation. Use native `fetch` (available in Node.js 18+).

**Implementation pattern:**

```typescript
// src/lib/jira.ts
const JIRA_BASE = process.env.JIRA_BASE_URL!; // e.g. https://company.atlassian.net

async function jiraFetch(path: string) {
  const token = Buffer.from(
    `${process.env.JIRA_EMAIL}:${process.env.JIRA_API_TOKEN}`
  ).toString('base64');

  const res = await fetch(`${JIRA_BASE}/rest/api/3${path}`, {
    headers: {
      Authorization: `Basic ${token}`,
      Accept: 'application/json',
    },
    next: { revalidate: 300 }, // 5-min cache in Next.js fetch
  });

  if (!res.ok) throw new Error(`Jira API error: ${res.status}`);
  return res.json();
}

export async function getEpicWithIssues(epicKey: string) {
  const epic = await jiraFetch(`/issue/${epicKey}`);
  const issues = await jiraFetch(`/search?jql=parent=${epicKey}&fields=summary,status,assignee`);
  return { epic, issues: issues.issues };
}
```

**Required env vars to add:**
```
JIRA_BASE_URL=https://company.atlassian.net
JIRA_EMAIL=service-account@company.com
JIRA_API_TOKEN=<Atlassian API token>
```

**Confidence note:** Jira Cloud REST API v3 is stable and this approach is LOW-risk. The Jira project scanner feature (bot scans recently completed epics) will require additional design with the Jira integration expert — architecture should leave room for a scheduled server action or cron endpoint.

---

### 4. Structured Export (JSON / Markdown)

**Recommendation: `@tiptap/extension-markdown` for Markdown; native JSON.stringify for JSON**

Since the editor moves to Tiptap, export becomes straightforward:
- JSON export: Tiptap's `editor.getJSON()` returns a clean JSON document — pass directly to `JSON.stringify`
- Markdown export: `@tiptap/extension-markdown` converts Tiptap JSON → Markdown string

For the Claude webpage generation downstream consumer, JSON is preferable because it preserves document structure (headings, lists, inline marks) without ambiguity of Markdown parsing.

| Package | Version | Purpose | Confidence |
|---------|---------|---------|------------|
| `@tiptap/extension-markdown` | ^2.4.0 | Tiptap JSON → Markdown string conversion | HIGH |

**No additional library needed for JSON export.** Tiptap's JSON document structure is deterministic and self-describing.

**Export server action pattern:**

```typescript
// src/lib/actions/export.ts
'use server';

export async function exportPost(postId: string, format: 'json' | 'markdown') {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: { sections: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!post) throw new Error('Post not found');

  if (format === 'json') {
    return JSON.stringify({
      title: post.title,
      department: post.department,
      status: post.status,
      sections: post.sections.map(s => ({
        heading: s.heading,
        content: JSON.parse(s.content), // Tiptap JSON document
      })),
    }, null, 2);
  }
  // markdown: convert each section's Tiptap JSON to markdown string
  // using generateText() or the markdown extension
}
```

---

### 5. Inline Comment Anchoring (Data Layer)

**No new library needed.** The inline comment system stores anchors as Tiptap marks in the document JSON, and comment threads in the existing `Comment` model with a new `markId` field. Thread replies are a new `CommentReply` model.

**Schema additions required:**

```prisma
// Add to existing Comment model:
model Comment {
  // ... existing fields
  markId    String?       // References the commentMark in the Tiptap document
  resolved  Boolean       @default(false)
  replies   CommentReply[]
}

model CommentReply {
  id        String   @id @default(cuid())
  commentId String
  comment   Comment  @relation(fields: [commentId], references: [id], onDelete: Cascade)
  authorId  String
  author    User     @relation(fields: [authorId], references: [id])
  content   String
  createdAt DateTime @default(now())
}
```

This eliminates any need for a third-party comment threading library.

---

### 6. Department-Based Organization

**No new library needed.** Department organization is a data model and routing concern:
- Add `department` field to `Post` model (enum or string)
- Add `Edition` model for newsletter editions
- New pages: `/editions`, `/editions/[id]`, `/editions/[id]/departments/[dept]`
- Status indicators are Tailwind-based UI — no additional library

**Schema additions:**

```prisma
model Edition {
  id          String   @id @default(cuid())
  name        String   // "Q1 2026 Capabilities"
  status      String   @default("draft") // draft | published | archived
  publishDate DateTime?
  posts       Post[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// Extend Post model:
model Post {
  // ... existing fields
  department  String?
  editionId   String?
  edition     Edition? @relation(fields: [editionId], references: [id])
}
```

---

### 7. Form Validation

**Recommendation: Zod (already recommended for Jira) + React Hook Form**

The existing codebase has no validation library (direct imperative checks). Adding structured form handling is valuable for the new features (project creation forms, PM self-service, Jira import).

| Package | Version | Purpose | Confidence |
|---------|---------|---------|------------|
| `zod` | ^3.23.0 | Schema validation for forms and API responses | HIGH |
| `react-hook-form` | ^7.52.0 | Form state management, integrates with Zod via resolver | HIGH |
| `@hookform/resolvers` | ^3.9.0 | Bridges react-hook-form with Zod schema validation | HIGH |

**Why react-hook-form over Formik:**
- react-hook-form has significantly smaller bundle size and fewer re-renders
- Formik is considered legacy in the React ecosystem as of 2025
- react-hook-form's Server Actions integration (via `action` prop) works natively with Next.js App Router

---

### 8. UI Components (Status Indicators, Cards, Navigation)

**Recommendation: Radix UI primitives (unstyled) + Tailwind**

The existing codebase uses raw Tailwind with no component library. For the new features (department tabs, project cards, status dropdowns, dialog/popover for inline comments), Radix UI provides accessible, unstyled primitives that pair with Tailwind without imposing a design system.

**Why not shadcn/ui:** shadcn/ui is a code-generation tool that copies Radix + Tailwind component code into your repo. It is the pragmatic choice if starting fresh. For an existing codebase with custom Tailwind styling, adding shadcn components risks visual inconsistency. Use Radix primitives directly and style them to match existing patterns.

**Why not Headless UI (Tailwind Labs):** Headless UI has fewer components and slower release cadence than Radix UI. Radix is more complete for this feature set.

| Package | Version | Purpose | Confidence |
|---------|---------|---------|------------|
| `@radix-ui/react-dialog` | ^1.1.0 | Comment thread popovers, modal dialogs | HIGH |
| `@radix-ui/react-popover` | ^1.1.0 | Inline comment anchor tooltip/panel | HIGH |
| `@radix-ui/react-tabs` | ^1.1.0 | Department navigation tabs within an edition | HIGH |
| `@radix-ui/react-select` | ^2.1.0 | Department filter, status selects | HIGH |
| `@radix-ui/react-tooltip` | ^1.1.0 | Status indicator tooltips | HIGH |
| `@radix-ui/react-dropdown-menu` | ^2.1.0 | Action menus on project cards | HIGH |

**Version note:** Radix UI packages are independent; each has its own semver. Verify exact current versions at implementation time. They are stable and rarely have breaking changes.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Rich text editor | Tiptap v2 | Slate.js | Slate has unstable API; Tiptap has better mark/decoration system for comment anchors |
| Rich text editor | Tiptap v2 | Quill v2 | Quill's DOM model is opinionated; difficult to anchor arbitrary comment ranges |
| Rich text editor | Tiptap v2 | Lexical (Meta) | Lexical is powerful but younger ecosystem; fewer community extensions for newsletter use cases |
| SSO auth | NextAuth.js v4 | Clerk | Hosted SaaS, per-seat pricing; unnecessary for internal tool already on Azure AD / Okta |
| SSO auth | NextAuth.js v4 | Auth0 | Same pricing concern as Clerk; adds third-party identity dependency |
| SSO auth | NextAuth.js v4 | NextAuth v5 (Auth.js) | Beta as of Aug 2025; breaking API changes; v4 is production-stable |
| Jira client | Direct fetch + Zod | `jira-client` npm | Unmaintained (last publish 2022); targets Jira Server v2, not Cloud v3 |
| Jira client | Direct fetch + Zod | `@atlassian/jira-js` | Heavy SDK; narrow integration surface doesn't justify full SDK |
| Form handling | React Hook Form | Formik | Formik is legacy; higher re-render count; weaker Server Actions integration |
| UI primitives | Radix UI | Headless UI | Fewer components; slower release cadence |
| UI primitives | Radix UI | shadcn/ui | Code-gen tool that risks visual inconsistency with existing Tailwind styling |

---

## Installation

```bash
# Rich text editor (Tiptap)
npm install @tiptap/react @tiptap/pm @tiptap/starter-kit \
  @tiptap/extension-highlight @tiptap/extension-typography \
  @tiptap/extension-character-count @tiptap/extension-placeholder \
  @tiptap/extension-link @tiptap/extension-markdown

# SSO authentication
npm install next-auth @auth/prisma-adapter

# Form validation
npm install zod react-hook-form @hookform/resolvers

# Radix UI primitives (install only what you use)
npm install @radix-ui/react-dialog @radix-ui/react-popover \
  @radix-ui/react-tabs @radix-ui/react-select \
  @radix-ui/react-tooltip @radix-ui/react-dropdown-menu
```

**No new dev dependencies required.** TypeScript types are bundled with all packages above.

---

## New Environment Variables

```bash
# SSO (Azure AD — swap provider values for Okta)
NEXTAUTH_URL=https://your-app-domain.com
NEXTAUTH_SECRET=<random 32-byte secret>
AZURE_AD_CLIENT_ID=<from Azure app registration>
AZURE_AD_CLIENT_SECRET=<from Azure app registration>
AZURE_AD_TENANT_ID=<from Azure AD tenant>

# Jira integration
JIRA_BASE_URL=https://company.atlassian.net
JIRA_EMAIL=service-account@company.com
JIRA_API_TOKEN=<Atlassian API token from account settings>
```

---

## Schema Migration Summary

These Prisma schema changes are required alongside library installation:

| Change | Required By | Risk |
|--------|------------|------|
| Add `Account`, `Session`, `VerificationToken` models | NextAuth Prisma adapter | Low — additive |
| Add `emailVerified`, `image` fields to `User` | NextAuth Prisma adapter | Low — nullable fields |
| Change `PostSection.content` from markdown String to Tiptap JSON String | Tiptap editor | **Medium — requires data migration of existing content** |
| Add `markId`, `resolved`, `replies` to `Comment` | Inline comment anchoring | Low — additive |
| Add `CommentReply` model | Threaded replies | Low — additive |
| Add `department`, `editionId` to `Post` | Department organization | Low — nullable fields |
| Add `Edition` model | Edition management | Low — additive |

**Migration risk note:** Converting `PostSection.content` from markdown strings to Tiptap JSON is the only migration with data transformation risk. The existing content must be parsed and re-serialized. The `@tiptap/extension-markdown` package can ingest markdown and output Tiptap JSON, making this a scripted migration via `prisma/migrate-content.ts`.

---

## Confidence Assessment

| Area | Confidence | Basis | Notes |
|------|------------|-------|-------|
| Tiptap v2 for rich text | HIGH | Well-established as of Aug 2025; widely used in production | Verify exact patch versions at install time |
| NextAuth.js v4 | HIGH | Production-stable; v4 provider APIs are stable | v5 stability unknown — check at implementation time |
| Radix UI primitives | HIGH | Stable, active maintenance, strong Tailwind ecosystem fit | Individual package versions need verification |
| Zod + React Hook Form | HIGH | De facto standard combination for Next.js forms | No concerns |
| Direct Jira REST API | MEDIUM | Jira Cloud API v3 is stable; pattern is proven | Exact API shape for epic + linked issues needs verification against live Jira instance |
| `@auth/prisma-adapter` compatibility | MEDIUM | Adapter maintained by Auth.js team; version matrix with NextAuth v4 needs careful matching | Check adapter changelog for Prisma 5.x compatibility |
| Tiptap → Markdown export | MEDIUM | `@tiptap/extension-markdown` is maintained by Tiptap team but less documented than core extensions | Test output format before committing to it for downstream Claude input |

---

## Sources

- Tiptap documentation and extension registry: https://tiptap.dev/docs/editor/extensions
- NextAuth.js v4 documentation: https://next-auth.js.org/
- NextAuth Prisma adapter: https://authjs.dev/reference/adapter/prisma
- Jira Cloud REST API v3: https://developer.atlassian.com/cloud/jira/platform/rest/v3/
- Radix UI component library: https://www.radix-ui.com/primitives
- React Hook Form: https://react-hook-form.com/
- Zod: https://zod.dev/

**Confidence levels are based on training data up to August 2025. Verify npm versions at implementation time — especially Tiptap (frequent releases) and NextAuth (v5 may have stabilized by 2026).**

# Technology Stack

**Analysis Date:** 2026-02-19

## Languages

**Primary:**
- TypeScript 5.5.0 - All application code (Next.js pages, components, server actions, utilities)
- JavaScript - Configuration files (next.config.js, postcss.config.js, tailwind.config.ts)

**Secondary:**
- TSX - React components with TypeScript
- SQL - Database queries via Prisma ORM

## Runtime

**Environment:**
- Node.js (version not pinned; no .nvmrc or .node-version file)

**Package Manager:**
- npm
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Next.js 14.2.0 - React framework with App Router, server actions, API routes
- React 18.3.0 - UI library
- React DOM 18.3.0 - DOM rendering

**Styling:**
- Tailwind CSS 3.4.4 - Utility-first CSS framework
- PostCSS 8.4.38 - CSS transformation pipeline
- Autoprefixer 10.4.19 - Vendor prefix automation

**ORM & Database:**
- Prisma 5.22.0 - Database ORM and client
- @prisma/client 5.22.0 - Runtime client for Prisma

**Content & UI:**
- React Markdown 9.0.1 - Markdown rendering in React components
- Remark GFM 4.0.0 - GitHub Flavored Markdown support for remark
- clsx 2.1.1 - Utility for conditional CSS classes
- date-fns 3.6.0 - Date manipulation and formatting

**Dev Tools:**
- tsx 4.16.0 - TypeScript executor (used for seed scripts)

## Key Dependencies

**Critical:**
- @prisma/client 5.22.0 - Bridges application to database; used in all server-side queries
- next 14.2.0 - Framework foundation for app router, server actions, middleware
- react 18.3.0 - Component framework
- react-markdown 9.0.1 - Markdown rendering for post sections

**Styling & Layout:**
- tailwindcss 3.4.4 - All component styling via Tailwind utilities
- autoprefixer 10.4.19 - Browser compatibility for CSS
- postcss 8.4.38 - CSS pipeline

**Type Definitions:**
- @types/node 20.14.0 - Node.js type definitions
- @types/react 18.3.0 - React component type definitions
- @types/react-dom 18.3.0 - React DOM type definitions

## Configuration

**Environment:**
- Configuration via `.env` file (see `.env.example`)
- Key vars:
  - `DATABASE_URL` - Database connection string (SQLite for local, Postgres for production)
  - `APP_PASSWORD` - Simple password gate for login authentication
  - `SLACK_WEBHOOK_URL` - Incoming webhook for Slack notifications
  - `APP_URL` - Base URL for notification links

**Build:**
- `tsconfig.json` - TypeScript compiler options with strict mode, path aliases (`@/*` → `./src/*`)
- `next.config.js` - Next.js configuration; enables server actions with 2mb body size limit
- `tailwind.config.ts` - Tailwind CSS configuration with custom brand color palette
- `postcss.config.js` - PostCSS plugin configuration (tailwindcss, autoprefixer)

**Database:**
- `prisma/schema.prisma` - Data model definitions (User, Post, PostSection, Comment, ReviewAssignment, ActivityEvent, Revision, Template)
- `prisma/seed.ts` - Database seeding script for test data
- `.env` (not committed) - Contains `DATABASE_URL` with dev.db or Postgres connection

## Platform Requirements

**Development:**
- Node.js (any version not explicitly pinned)
- npm for package management
- SQLite for local development (file-based, committed as `prisma/dev.db`)

**Production:**
- Node.js runtime
- PostgreSQL or SQLite database
- Environment variables configured (see `.env.example`)
- Slack webhook endpoint (optional; notifications fallback to console.log)

## Build & Deployment

**Build Command:**
```bash
npm run build
```

**Development Server:**
```bash
npm run dev
```

**Database Setup:**
```bash
npm run setup        # Generate client + push schema + seed
npm run db:push     # Sync schema to database
npm run db:generate # Generate Prisma client
npm run db:seed     # Run seed script
npm run db:reset    # Reset and re-seed
npm run db:studio   # Open Prisma Studio GUI
```

**Linting:**
```bash
npm run lint        # Next.js built-in linter
```

---

*Stack analysis: 2026-02-19*

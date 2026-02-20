# Capabilities Editor

A purpose-built editor for PMO to draft, review, and publish Capabilities posts with workflow, reviewers, approvals, notifications, and audit trail.

## Quick Start

```bash
# Install dependencies
npm install

# Set up database + seed data
npm run setup

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Login:** Password is `demo` (configurable via `APP_PASSWORD` in `.env`). Then pick a user to sign in as.

## Seed Users

| Name          | Role     | Email              |
|---------------|----------|--------------------|
| Alice Chen    | Admin    | alice@company.com  |
| Bob Martinez  | Reviewer | bob@company.com    |
| Carol Patel   | Author   | carol@company.com  |
| Dave Kim      | Reviewer | dave@company.com   |

## Features

- **Posts CRUD** — Create, edit, duplicate, archive posts with structured sections
- **Markdown editing** — Per-section markdown with preview
- **Workflow** — Draft → In Review → Approved → Scheduled → Published → Archived
- **Reviews & Approvals** — Assign reviewers, approve or request changes
- **Comments** — General and section-level comment threads
- **Templates** — 3 built-in templates for consistent structure
- **Activity Log** — Full audit trail of every action
- **Autosave** — Debounced autosave + explicit save with revision history
- **Slack Notifications** — Webhook integration for key events
- **Simple Auth** — Password gate with user selection

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable           | Description                          | Default               |
|--------------------|--------------------------------------|-----------------------|
| `DATABASE_URL`     | SQLite or Postgres connection string | `file:./dev.db`       |
| `APP_PASSWORD`     | Password for login gate              | `demo`                |
| `SLACK_WEBHOOK_URL`| Slack incoming webhook URL           | (empty = logs only)   |
| `APP_URL`          | Base URL for links in notifications  | `http://localhost:3000`|

## Tech Stack

- **Next.js 14** (App Router) + TypeScript
- **Tailwind CSS** for styling
- **Prisma** ORM (SQLite local, Postgres-ready)
- **Server Actions** for mutations

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run setup        # Generate + push + seed
npm run db:studio    # Open Prisma Studio
npm run db:reset     # Reset DB and re-seed
```

## Switching to Postgres

1. Update `prisma/schema.prisma`: change `provider = "sqlite"` to `provider = "postgresql"`
2. Update `DATABASE_URL` in `.env` to your Postgres connection string
3. Run `npm run setup`

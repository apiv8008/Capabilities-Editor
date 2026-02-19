import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Users
  const alice = await prisma.user.upsert({
    where: { email: 'alice@company.com' },
    update: {},
    create: {
      name: 'Alice Chen',
      email: 'alice@company.com',
      role: 'editor',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@company.com' },
    update: {},
    create: {
      name: 'Bob Martinez',
      email: 'bob@company.com',
      role: 'pm',
    },
  });

  const carol = await prisma.user.upsert({
    where: { email: 'carol@company.com' },
    update: {},
    create: {
      name: 'Carol Patel',
      email: 'carol@company.com',
      role: 'pm',
    },
  });

  const dave = await prisma.user.upsert({
    where: { email: 'dave@company.com' },
    update: {},
    create: {
      name: 'Dave Kim',
      email: 'dave@company.com',
      role: 'pm',
    },
  });

  // Templates
  const standardTemplate = await prisma.template.upsert({
    where: { id: 'tpl-standard' },
    update: {},
    create: {
      id: 'tpl-standard',
      name: 'Standard Capabilities Post',
      description: 'The default template for most capability announcements',
      category: 'general',
      sections: JSON.stringify([
        { heading: 'Problem / Context', placeholder: 'What problem does this solve? What was the situation before?' },
        { heading: 'What Changed', placeholder: 'Describe the change clearly. Include before/after if helpful.' },
        { heading: 'Impact / Why It Matters', placeholder: 'Who is affected? What does this enable? Quantify if possible.' },
        { heading: 'How to Use', placeholder: 'Steps, links, or instructions to get started.' },
        { heading: 'Links / Resources', placeholder: 'Related docs, repos, dashboards, Confluence pages, etc.' },
        { heading: 'Credits / Owners', placeholder: 'Who built this? Who maintains it? Contact for questions.' },
      ]),
    },
  });

  await prisma.template.upsert({
    where: { id: 'tpl-release' },
    update: {},
    create: {
      id: 'tpl-release',
      name: 'Technical Release Notes',
      description: 'For engineering-focused releases with breaking changes and migration steps',
      category: 'platform',
      sections: JSON.stringify([
        { heading: 'Release Summary', placeholder: 'One-paragraph overview of what shipped.' },
        { heading: 'New Features', placeholder: 'List new features with descriptions.' },
        { heading: 'Bug Fixes', placeholder: 'List bugs fixed in this release.' },
        { heading: 'Breaking Changes', placeholder: 'List any breaking changes and migration steps.' },
        { heading: 'Migration Guide', placeholder: 'Step-by-step migration instructions if needed.' },
        { heading: 'Known Issues', placeholder: 'Any known issues or limitations.' },
        { heading: 'Links / Resources', placeholder: 'Related PRs, docs, runbooks.' },
      ]),
    },
  });

  await prisma.template.upsert({
    where: { id: 'tpl-quickwin' },
    update: {},
    create: {
      id: 'tpl-quickwin',
      name: 'Quick Win / Small Improvement',
      description: 'Lightweight template for small but valuable improvements',
      category: 'general',
      sections: JSON.stringify([
        { heading: 'What Changed', placeholder: 'Briefly describe the improvement.' },
        { heading: 'Why It Matters', placeholder: 'Who benefits and how?' },
        { heading: 'How to Use', placeholder: 'Link or quick instructions.' },
        { heading: 'Owner', placeholder: 'Who did this?' },
      ]),
    },
  });

  // Sample posts
  const post1 = await prisma.post.create({
    data: {
      title: 'New CI/CD Pipeline for Platform Services',
      summary: 'Migrated all platform services to the new GitHub Actions pipeline with 40% faster builds.',
      category: 'platform',
      tags: 'ci-cd, github-actions, platform',
      status: 'in_review',
      ownerId: alice.id,
      sections: {
        create: [
          {
            heading: 'Problem / Context',
            content: 'Our Jenkins-based CI/CD pipeline was becoming a bottleneck:\n- Average build time: **12 minutes**\n- Frequent flaky failures (3-5 per day)\n- Hard to debug and maintain\n- No caching across builds',
            sortOrder: 0,
          },
          {
            heading: 'What Changed',
            content: 'We migrated all 14 platform services to **GitHub Actions** with:\n- Parallel test execution\n- Docker layer caching\n- Automatic rollback on failure\n- Built-in PR preview environments',
            sortOrder: 1,
          },
          {
            heading: 'Impact / Why It Matters',
            content: '- Build time reduced from 12min to **7min** (40% faster)\n- Flaky failure rate dropped to <1 per day\n- All platform engineers now have self-service CI/CD\n- Cost savings: ~$2,000/month from decommissioning Jenkins',
            sortOrder: 2,
          },
          {
            heading: 'How to Use',
            content: 'All platform services are already migrated. For new services:\n1. Use the `platform-service-template` repo\n2. GitHub Actions workflows are included by default\n3. See the [migration guide](https://wiki.internal/ci-migration) for custom setups',
            sortOrder: 3,
          },
          {
            heading: 'Links / Resources',
            content: '- [Migration guide](https://wiki.internal/ci-migration)\n- [GitHub Actions dashboard](https://github.com/org/actions)\n- [Runbook: CI/CD troubleshooting](https://wiki.internal/ci-runbook)',
            sortOrder: 4,
          },
          {
            heading: 'Credits / Owners',
            content: 'Built by the **Platform Engineering** team.\n- Lead: Alice Chen\n- Contributors: Dave Kim, Bob Martinez\n\nQuestions? Reach out in #platform-eng',
            sortOrder: 5,
          },
        ],
      },
      activityEvents: {
        create: [
          { action: 'created', details: 'Post created', userId: alice.id },
          { action: 'status_changed', details: 'Status changed from draft to in_review', userId: alice.id },
        ],
      },
      reviewAssignments: {
        create: [
          { reviewerId: bob.id, status: 'pending' },
          { reviewerId: dave.id, status: 'approved', decidedAt: new Date() },
        ],
      },
    },
  });

  await prisma.comment.create({
    data: {
      content: 'Great writeup! Can you add the cost comparison to the Impact section?',
      postId: post1.id,
      authorId: bob.id,
    },
  });

  const post2 = await prisma.post.create({
    data: {
      title: 'Unified Error Tracking with Sentry',
      summary: 'All services now report to a single Sentry org with standardized error grouping.',
      category: 'tooling',
      tags: 'observability, sentry, monitoring',
      status: 'published',
      ownerId: carol.id,
      sections: {
        create: [
          {
            heading: 'Problem / Context',
            content: 'Error tracking was fragmented across 3 different tools (Sentry, Bugsnag, custom logging). Engineers spent too much time correlating errors across systems.',
            sortOrder: 0,
          },
          {
            heading: 'What Changed',
            content: 'Consolidated all error reporting into a single **Sentry organization** with:\n- Standardized SDK configuration\n- Automatic release tracking\n- Source map uploads in CI\n- Slack alerts for new error spikes',
            sortOrder: 1,
          },
          {
            heading: 'Impact / Why It Matters',
            content: 'Mean time to detect errors reduced by **60%**. All teams now have a single pane of glass for error monitoring.',
            sortOrder: 2,
          },
          {
            heading: 'How to Use',
            content: 'Add the Sentry SDK to your service. See [setup guide](https://wiki.internal/sentry-setup).',
            sortOrder: 3,
          },
          {
            heading: 'Links / Resources',
            content: '- [Sentry dashboard](https://sentry.io/org)\n- [Setup guide](https://wiki.internal/sentry-setup)',
            sortOrder: 4,
          },
          {
            heading: 'Credits / Owners',
            content: 'Carol Patel (Observability team)',
            sortOrder: 5,
          },
        ],
      },
      activityEvents: {
        create: [
          { action: 'created', details: 'Post created', userId: carol.id },
          { action: 'status_changed', details: 'Status changed from draft to in_review', userId: carol.id },
          { action: 'approved', details: 'Bob Martinez approved', userId: bob.id },
          { action: 'status_changed', details: 'Status changed from in_review to published', userId: carol.id },
        ],
      },
    },
  });

  const post3 = await prisma.post.create({
    data: {
      title: 'Slack Bot for On-Call Rotation',
      summary: 'Quick win: a Slack bot that shows who is currently on-call for any team.',
      category: 'tooling',
      tags: 'slack, on-call, quick-win',
      status: 'draft',
      ownerId: dave.id,
      sections: {
        create: [
          {
            heading: 'What Changed',
            content: 'Built a Slack bot that responds to `/oncall [team]` with the current on-call person and their contact info.',
            sortOrder: 0,
          },
          {
            heading: 'Why It Matters',
            content: 'No more digging through PagerDuty to find who is on-call. Instant answer in Slack.',
            sortOrder: 1,
          },
          {
            heading: 'How to Use',
            content: 'Type `/oncall platform` in any Slack channel.',
            sortOrder: 2,
          },
          {
            heading: 'Owner',
            content: 'Dave Kim',
            sortOrder: 3,
          },
        ],
      },
      activityEvents: {
        create: [
          { action: 'created', details: 'Post created', userId: dave.id },
        ],
      },
    },
  });

  console.log('Seeded:');
  console.log(`  - 4 users (alice, bob, carol, dave)`);
  console.log(`  - 3 templates`);
  console.log(`  - 3 sample posts`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

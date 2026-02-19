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

  // Templates (unchanged)
  await prisma.template.upsert({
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

  // Edition > Department > Project hierarchy
  const edition = await prisma.edition.create({
    data: {
      name: 'Q1 2026 Capabilities',
      status: 'in_progress',
      description: 'First quarterly capabilities newsletter covering platform, observability, and developer experience updates.',
      departments: {
        create: [
          {
            name: 'Platform Engineering',
            pmId: bob.id,
            sortOrder: 0,
            projects: {
              create: [
                {
                  title: 'New CI/CD Pipeline for Platform Services',
                  roughNotes: 'Migrated all platform services to GitHub Actions with 40% faster builds. Jenkins decommissioned. Cost savings ~$2k/month.',
                  summary: 'Migrated all platform services to the new GitHub Actions pipeline with 40% faster builds.',
                  status: 'pm_review',
                  ownerId: bob.id,
                  sections: {
                    create: [
                      {
                        sectionType: 'whats_new',
                        heading: "What's New",
                        content: 'We migrated all 14 platform services to **GitHub Actions** with:\n- Parallel test execution\n- Docker layer caching\n- Automatic rollback on failure\n- Built-in PR preview environments\n\nAverage build time reduced from 12min to **7min** (40% faster). Flaky failure rate dropped to <1 per day.',
                        sortOrder: 0,
                      },
                      {
                        sectionType: 'impact',
                        heading: 'Impact',
                        content: '- Build time reduced from 12min to **7min** (40% faster)\n- Flaky failure rate dropped to <1 per day\n- All platform engineers now have self-service CI/CD\n- Cost savings: ~$2,000/month from decommissioning Jenkins',
                        sortOrder: 1,
                      },
                      {
                        sectionType: 'team_members',
                        heading: 'Team Members',
                        content: 'Built by the **Platform Engineering** team.\n- Lead: Bob Martinez\n- Contributors: Dave Kim, Alice Chen\n\nQuestions? Reach out in #platform-eng',
                        sortOrder: 2,
                      },
                      {
                        sectionType: 'custom',
                        heading: 'How to Use',
                        content: 'All platform services are already migrated. For new services:\n1. Use the `platform-service-template` repo\n2. GitHub Actions workflows are included by default\n3. See the [migration guide](https://wiki.internal/ci-migration) for custom setups',
                        sortOrder: 3,
                      },
                      {
                        sectionType: 'custom',
                        heading: 'Links / Resources',
                        content: '- [Migration guide](https://wiki.internal/ci-migration)\n- [GitHub Actions dashboard](https://github.com/org/actions)\n- [Runbook: CI/CD troubleshooting](https://wiki.internal/ci-runbook)',
                        sortOrder: 4,
                      },
                      {
                        sectionType: 'team_member_quotes',
                        heading: 'Team Member Quotes',
                        content: '> "The new pipeline cut our deploy time in half. No more babysitting Jenkins." -- Dave Kim',
                        sortOrder: 5,
                      },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: 'Observability',
            pmId: carol.id,
            sortOrder: 1,
            projects: {
              create: [
                {
                  title: 'Unified Error Tracking with Sentry',
                  roughNotes: 'Consolidated error tracking from 3 tools into single Sentry org. MTTD reduced by 60%.',
                  summary: 'All services now report to a single Sentry org with standardized error grouping.',
                  status: 'published',
                  ownerId: carol.id,
                  sections: {
                    create: [
                      {
                        sectionType: 'whats_new',
                        heading: "What's New",
                        content: 'Consolidated all error reporting into a single **Sentry organization** with:\n- Standardized SDK configuration\n- Automatic release tracking\n- Source map uploads in CI\n- Slack alerts for new error spikes',
                        sortOrder: 0,
                      },
                      {
                        sectionType: 'impact',
                        heading: 'Impact',
                        content: 'Mean time to detect errors reduced by **60%**. All teams now have a single pane of glass for error monitoring. Engineers no longer need to check 3 different tools.',
                        sortOrder: 1,
                      },
                      {
                        sectionType: 'team_members',
                        heading: 'Team Members',
                        content: 'Carol Patel (Observability team lead)\n\nSetup questions? Reach out in #observability',
                        sortOrder: 2,
                      },
                      {
                        sectionType: 'custom',
                        heading: 'How to Use',
                        content: 'Add the Sentry SDK to your service. See [setup guide](https://wiki.internal/sentry-setup).\n\nLinks:\n- [Sentry dashboard](https://sentry.io/org)\n- [Setup guide](https://wiki.internal/sentry-setup)',
                        sortOrder: 3,
                      },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: 'Developer Experience',
            pmId: dave.id,
            sortOrder: 2,
            projects: {
              create: [
                {
                  title: 'Slack Bot for On-Call Rotation',
                  roughNotes: 'Quick win: a Slack bot that shows who is currently on-call for any team. Type /oncall [team] in Slack. No more digging through PagerDuty.',
                  summary: '',
                  status: 'draft',
                  ownerId: dave.id,
                  sections: {
                    create: [
                      {
                        sectionType: 'whats_new',
                        heading: "What's New",
                        content: 'Built a Slack bot that responds to `/oncall [team]` with the current on-call person and their contact info.',
                        sortOrder: 0,
                      },
                      {
                        sectionType: 'impact',
                        heading: 'Impact',
                        content: 'No more digging through PagerDuty to find who is on-call. Instant answer in Slack.',
                        sortOrder: 1,
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    include: {
      departments: {
        include: {
          projects: true,
        },
      },
    },
  });

  // Get project references for comments, reviews, and activity events
  const platformDept = edition.departments.find((d) => d.name === 'Platform Engineering')!;
  const observabilityDept = edition.departments.find((d) => d.name === 'Observability')!;
  const devExpDept = edition.departments.find((d) => d.name === 'Developer Experience')!;

  const cicdProject = platformDept.projects[0];
  const sentryProject = observabilityDept.projects[0];
  const slackBotProject = devExpDept.projects[0];

  // Sample comments
  await prisma.comment.create({
    data: {
      content: 'Great writeup! Can you add the cost comparison to the Impact section?',
      projectId: cicdProject.id,
      authorId: alice.id,
    },
  });

  await prisma.comment.create({
    data: {
      content: 'The Sentry setup guide link needs updating -- the wiki page moved.',
      projectId: sentryProject.id,
      authorId: bob.id,
    },
  });

  // Review assignments
  await prisma.reviewAssignment.create({
    data: {
      projectId: cicdProject.id,
      reviewerId: alice.id,
      status: 'pending',
    },
  });

  await prisma.reviewAssignment.create({
    data: {
      projectId: sentryProject.id,
      reviewerId: alice.id,
      status: 'approved',
      decidedAt: new Date(),
    },
  });

  // Activity events
  await prisma.activityEvent.createMany({
    data: [
      { action: 'created', details: 'Project created', projectId: cicdProject.id, userId: bob.id },
      { action: 'status_changed', details: 'Status changed from draft to pm_review', projectId: cicdProject.id, userId: bob.id },
      { action: 'created', details: 'Project created', projectId: sentryProject.id, userId: carol.id },
      { action: 'status_changed', details: 'Status changed from draft to published', projectId: sentryProject.id, userId: carol.id },
      { action: 'approved', details: 'Alice Chen approved', projectId: sentryProject.id, userId: alice.id },
      { action: 'created', details: 'Project created', projectId: slackBotProject.id, userId: dave.id },
      { action: 'created', details: 'Edition created: Q1 2026 Capabilities', editionId: edition.id, userId: alice.id },
    ],
  });

  console.log('Seeded:');
  console.log(`  - 4 users (alice, bob, carol, dave)`);
  console.log(`  - 3 templates`);
  console.log(`  - 1 edition: "${edition.name}"`);
  console.log(`  - 3 departments (Platform Engineering, Observability, Developer Experience)`);
  console.log(`  - 3 projects with ${cicdProject.title ? 'sections' : 'data'}`);
  console.log(`  - 2 comments, 2 review assignments, 7 activity events`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

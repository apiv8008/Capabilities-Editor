// Edition statuses (locked decision)
export const EDITION_STATUSES = [
  'draft',
  'in_progress',
  'review',
  'published',
] as const;

export type EditionStatus = (typeof EDITION_STATUSES)[number];

export const EDITION_STATUS_LABELS: Record<EditionStatus, string> = {
  draft: 'Draft',
  in_progress: 'In Progress',
  review: 'Review',
  published: 'Published',
};

export const EDITION_STATUS_COLORS: Record<EditionStatus, string> = {
  draft: 'bg-gray-100 text-gray-700',
  in_progress: 'bg-blue-100 text-blue-800',
  review: 'bg-amber-100 text-amber-800',
  published: 'bg-emerald-100 text-emerald-800',
};

// Project statuses (locked decision - Linear-style kanban)
export const PROJECT_STATUSES = [
  'draft',
  'waiting_for_info',
  'pm_review',
  'editor_review',
  'approved',
  'published',
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: 'Draft',
  waiting_for_info: 'Waiting for Info',
  pm_review: 'PM Review',
  editor_review: 'Editor Review',
  approved: 'Approved',
  published: 'Published',
};

export const PROJECT_STATUS_COLORS: Record<ProjectStatus, string> = {
  draft: 'bg-gray-100 text-gray-700',
  waiting_for_info: 'bg-orange-100 text-orange-800',
  pm_review: 'bg-amber-100 text-amber-800',
  editor_review: 'bg-blue-100 text-blue-800',
  approved: 'bg-emerald-100 text-emerald-800',
  published: 'bg-brand-100 text-brand-800',
};

// Project status transitions (free movement - all statuses can transition to any other)
// Statuses are informational labels, not enforced gates. Phase 5 will layer approval enforcement on top.
export const PROJECT_STATUS_TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  draft: ['waiting_for_info', 'pm_review', 'editor_review', 'approved', 'published'],
  waiting_for_info: ['draft', 'pm_review', 'editor_review', 'approved', 'published'],
  pm_review: ['draft', 'waiting_for_info', 'editor_review', 'approved', 'published'],
  editor_review: ['draft', 'waiting_for_info', 'pm_review', 'approved', 'published'],
  approved: ['draft', 'waiting_for_info', 'pm_review', 'editor_review', 'published'],
  published: ['draft', 'waiting_for_info', 'pm_review', 'editor_review', 'approved'],
};

// Section types (flexible - may change in the future)
export const SECTION_TYPES = [
  'title',
  'short_summary_intro',
  'whats_new',
  'impact',
  'team_member_quotes',
  'team_members',
  'custom',
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export const SECTION_TYPE_LABELS: Record<SectionType, string> = {
  title: 'Title',
  short_summary_intro: 'Short Summary / Intro',
  whats_new: "What's New",
  impact: 'Impact',
  team_member_quotes: 'Team Member Quotes',
  team_members: 'Team Members',
  custom: 'Custom',
};

// Default sections for new projects
export const DEFAULT_SECTIONS = [
  { heading: "What's New", sectionType: 'whats_new' as SectionType, placeholder: 'Describe what changed or was built.' },
  { heading: 'Impact', sectionType: 'impact' as SectionType, placeholder: 'Who is affected and how? Quantify if possible.' },
  { heading: 'Team Members', sectionType: 'team_members' as SectionType, placeholder: 'Who built this? Who maintains it?' },
];

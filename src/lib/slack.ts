const WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

interface SlackMessage {
  text: string;
  blocks?: unknown[];
}

export async function sendSlackNotification(message: SlackMessage): Promise<boolean> {
  if (!WEBHOOK_URL) {
    console.log('[Slack] No webhook configured. Message:', message.text);
    return false;
  }

  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
    return res.ok;
  } catch (err) {
    console.error('[Slack] Failed to send notification:', err);
    return false;
  }
}

export function projectCreatedMessage(projectTitle: string, projectId: string, authorName: string) {
  return sendSlackNotification({
    text: `New project created: *${projectTitle}* by ${authorName}`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*New Project*\n<${APP_URL}/projects/${projectId}|${projectTitle}>\nCreated by ${authorName}`,
        },
      },
    ],
  });
}

export function statusChangedMessage(
  projectTitle: string,
  projectId: string,
  oldStatus: string,
  newStatus: string,
  changedBy: string
) {
  return sendSlackNotification({
    text: `Status changed: ${projectTitle} — ${oldStatus} → ${newStatus} (by ${changedBy})`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Status Changed*\n<${APP_URL}/projects/${projectId}|${projectTitle}>\n\`${oldStatus}\` → \`${newStatus}\` by ${changedBy}`,
        },
      },
    ],
  });
}

export function reviewerAssignedMessage(
  projectTitle: string,
  projectId: string,
  reviewerName: string,
  assignedBy: string
) {
  return sendSlackNotification({
    text: `${reviewerName} assigned as reviewer on: ${projectTitle}`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Reviewer Assigned*\n<${APP_URL}/projects/${projectId}|${projectTitle}>\n${reviewerName} assigned by ${assignedBy}`,
        },
      },
    ],
  });
}

export function projectApprovedMessage(projectTitle: string, projectId: string) {
  return sendSlackNotification({
    text: `All reviewers approved: ${projectTitle}`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Project Approved* :white_check_mark:\n<${APP_URL}/projects/${projectId}|${projectTitle}>\nAll assigned reviewers have approved.`,
        },
      },
    ],
  });
}

export function commentAddedMessage(
  projectTitle: string,
  projectId: string,
  authorName: string,
  commentPreview: string
) {
  return sendSlackNotification({
    text: `New comment on "${projectTitle}" by ${authorName}: ${commentPreview}`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*New Comment*\n<${APP_URL}/projects/${projectId}|${projectTitle}>\n${authorName}: ${commentPreview.slice(0, 200)}`,
        },
      },
    ],
  });
}

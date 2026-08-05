import { LinearClient } from '@linear/sdk';
import { config } from './config.js';

const client = new LinearClient({ apiKey: config.linear.apiKey });

/**
 * Create a Linear issue on the configured team/board.
 * Returns { id, identifier, url, title }.
 */
export async function createIssue({ title, description, assigneeId, priority }) {
  const payload = {
    teamId: config.linear.teamId,
    title,
  };
  if (description) payload.description = description;
  if (assigneeId) payload.assigneeId = assigneeId;
  if (config.linear.defaultStateId) payload.stateId = config.linear.defaultStateId;
  if (priority) payload.priority = priority; // 1 urgent .. 4 low

  const result = await client.createIssue(payload);
  if (!result.success) {
    throw new Error('Linear rejected the issue creation.');
  }
  const issue = await result.issue;
  return {
    id: issue.id,
    identifier: issue.identifier,
    url: issue.url,
    title: issue.title,
  };
}

/** Reassign an existing issue (used by the inline buttons). */
export async function reassignIssue(issueId, assigneeId) {
  const result = await client.updateIssue(issueId, { assigneeId });
  return result.success;
}

/** Change priority of an existing issue (used by the inline buttons). */
export async function setPriority(issueId, priority) {
  const result = await client.updateIssue(issueId, { priority });
  return result.success;
}

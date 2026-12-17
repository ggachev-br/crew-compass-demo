/**
 * Raises the demo tickets from demo/aisle-be-back/tickets.mjs in the service project.
 * The request type only takes a summary on the portal, so the description and fields
 * are set right after through the Jira API.
 * Skips any ticket whose summary already exists in the project, so it is safe to re-run.
 */
import { log } from './atlassian.mjs';
import { FIELD_NAMES, REQUEST_TYPE, DONE_STATUS } from './jira-setup.mjs';
import { OPEN, RESOLVED } from '../aisle-be-back/tickets.mjs';

async function fieldIds(call) {
  const all = await call('GET', '/rest/api/3/field');
  const id = (name) => {
    const field = all.find((f) => f.custom && f.name === name);
    if (!field) throw new Error(`Field "${name}" not found: run the jira step first`);
    return field.id;
  };
  return { store: id(FIELD_NAMES.store), equipment: id(FIELD_NAMES.equipment) };
}

async function requestType(call, projectKey) {
  const desk = await call('GET', `/rest/servicedeskapi/servicedesk/projectKey:${projectKey}`);
  const page = await call('GET', `/rest/servicedeskapi/servicedesk/${desk.id}/requesttype?limit=100`);
  const type = page.values.find((r) => r.name === REQUEST_TYPE);
  if (!type) throw new Error(`Request type "${REQUEST_TYPE}" not found: run the jira step first`);
  return { deskId: desk.id, requestTypeId: type.id };
}

/** Summary -> key of every ticket already in the project. */
async function existingTickets(call, projectKey) {
  const keys = new Map();
  let nextPageToken;
  do {
    const page = await call('POST', '/rest/api/3/search/jql', { jql: `project = "${projectKey}"`, fields: ['summary'], maxResults: 100, nextPageToken });
    for (const issue of page.issues) keys.set(issue.fields.summary, issue.key);
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);
  return keys;
}

/** Plain text as an Atlassian Document Format paragraph. */
const adf = (text) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

export function ticketFields(ticket, ids) {
  const fields = { [ids.store]: { value: ticket.store }, description: adf(ticket.description) };
  if (ticket.equipment) {
    const [parent, child] = ticket.equipment;
    fields[ids.equipment] = child ? { value: parent, child: { value: child } } : { value: parent };
  }
  if (ticket.priority) fields.priority = { name: ticket.priority };
  return fields;
}

async function transition(call, key, statusName) {
  const { transitions } = await call('GET', `/rest/api/3/issue/${key}/transitions`);
  const match = transitions.find((t) => t.to.name.toLowerCase() === statusName.toLowerCase());
  if (!match) throw new Error(`${key}: no transition to "${statusName}"`);
  await call('POST', `/rest/api/3/issue/${key}/transitions`, { transition: { id: match.id } });
}

async function create(call, ticket, { deskId, requestTypeId, ids, finalStatus }) {
  const request = await call('POST', '/rest/servicedeskapi/request', {
    serviceDeskId: deskId,
    requestTypeId,
    requestFieldValues: { summary: ticket.summary },
  });
  const key = request.issueKey;
  await call('PUT', `/rest/api/3/issue/${key}`, { fields: ticketFields(ticket, ids) });
  for (const body of ticket.comments ?? []) await call('POST', `/rest/servicedeskapi/request/${key}/comment`, { body, public: true });
  if (finalStatus) await transition(call, key, finalStatus);
  log(`${key} ${ticket.summary}${finalStatus ? ` [${finalStatus}]` : ''}`);
  return key;
}

export async function seedTickets({ call }, { projectKey }) {
  const ids = await fieldIds(call);
  const { deskId, requestTypeId } = await requestType(call, projectKey);
  const keys = await existingTickets(call, projectKey);
  const before = keys.size;
  const created = [];
  for (const [list, resolved] of [[OPEN, false], [RESOLVED, true]]) {
    for (const ticket of list) {
      if (keys.has(ticket.summary)) continue;
      const key = await create(call, ticket, { deskId, requestTypeId, ids, finalStatus: resolved ? DONE_STATUS : ticket.status });
      keys.set(ticket.summary, key);
      created.push(ticket);
    }
  }
  // Links only for tickets created now, so a re-run never duplicates them.
  const keyById = new Map(OPEN.filter((t) => t.id).map((t) => [t.id, keys.get(t.summary)]));
  for (const ticket of created) {
    for (const target of ticket.links ?? []) {
      await call('POST', '/rest/api/3/issueLink', {
        type: { name: 'Relates' },
        inwardIssue: { key: keys.get(ticket.summary) },
        outwardIssue: { key: keyById.get(target) },
      });
      log(`${keys.get(ticket.summary)} relates to ${keyById.get(target)}`);
    }
  }
  log(`Created ${created.length} tickets (${before} already existed).`);
}

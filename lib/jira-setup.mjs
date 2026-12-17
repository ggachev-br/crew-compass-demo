/**
 * Creates the demo's Jira Service Management project: workflow and statuses,
 * the "Store" and "Equipment" fields, and a request type.
 * Idempotent: every step looks for what exists and adds only what is missing.
 *
 * Needs a Jira admin. The IT service management template brings the
 * "Time to resolution" SLA the policy page watches.
 */
import { log, sleep } from './atlassian.mjs';
import { EQUIPMENT_OPTIONS, STORE_OPTIONS } from '../aisle-be-back/tickets.mjs';

export const PROJECT_NAME = 'Aisle Be Back Store Support';
const TEMPLATE = 'com.atlassian.servicedesk:itil-v2-service-desk-project';
export const ISSUE_TYPE = 'Incident';
const WORKFLOW = 'Aisle Be Back - store support';
export const REQUEST_TYPE = 'Store equipment problem';
export const FIELD_NAMES = { store: 'Store', equipment: 'Equipment' };
export const DONE_STATUS = 'Resolved';

/** Status name and category; the first one is where tickets start. */
const STATUSES = [
  ['Open', 'TODO'],
  ['In Progress', 'IN_PROGRESS'],
  ['On Hold', 'IN_PROGRESS'],
  ['Waiting for Supplier', 'IN_PROGRESS'],
  ['Reopened', 'TODO'],
  [DONE_STATUS, 'DONE'],
];
const DONE_RESOLUTION = 'Done';

const T = 'com.atlassian.jira.plugin.system.customfieldtypes:';
const FIELDS = [
  { name: FIELD_NAMES.store, type: 'select', searcher: 'multiselectsearcher', options: STORE_OPTIONS },
  { name: FIELD_NAMES.equipment, type: 'cascadingselect', searcher: 'cascadingselectsearcher', options: EQUIPMENT_OPTIONS },
];

async function waitForTask(call, taskUrl) {
  const id = String(taskUrl).split('/').pop();
  for (let i = 0; i < 60; i++) {
    const task = await call('GET', `/rest/api/3/task/${id}`);
    if (task.status === 'COMPLETE') return task;
    if (['FAILED', 'CANCELLED', 'DEAD'].includes(task.status)) throw new Error(`Jira task ${id} ${task.status}: ${task.message}`);
    await sleep(2000);
  }
  throw new Error(`Jira task ${id} did not finish in time`);
}

async function allPages(call, path) {
  const out = [];
  for (let startAt = 0; ;) {
    const page = await call('GET', `${path}${path.includes('?') ? '&' : '?'}startAt=${startAt}&maxResults=100`);
    out.push(...page.values);
    if (page.isLast || !page.values.length) return out;
    startAt += page.values.length;
  }
}

async function ensureProject(call, key) {
  try {
    const project = await call('GET', `/rest/api/3/project/${key}`);
    log(`Project ${key} exists ("${project.name}")`);
    return project;
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  const me = await call('GET', '/rest/api/3/myself');
  await call('POST', '/rest/api/3/project', {
    key,
    name: PROJECT_NAME,
    projectTypeKey: 'service_desk',
    projectTemplateKey: TEMPLATE,
    leadAccountId: me.accountId,
    assigneeType: 'UNASSIGNED',
    description: 'Demo store support project for Crew Compass. Aisle Be Back is a made-up supermarket chain.',
  });
  log(`Project ${key} created`);
  return call('GET', `/rest/api/3/project/${key}`);
}

function issueTypeOf(project) {
  const type = project.issueTypes.find((t) => t.name === ISSUE_TYPE);
  if (!type) throw new Error(`Project ${project.key} has no work type "${ISSUE_TYPE}"`);
  return type;
}

async function findStatus(call, name) {
  const page = await call('GET', `/rest/api/3/statuses/search?searchString=${encodeURIComponent(name)}&maxResults=200`);
  return page.values.find((s) => s.name.toLowerCase() === name.toLowerCase() && s.scope?.type === 'GLOBAL') ?? null;
}

async function ensureWorkflow(call) {
  const found = await call('GET', `/rest/api/3/workflows/search?queryString=${encodeURIComponent(WORKFLOW)}`);
  if (found.values?.some((w) => w.name === WORKFLOW)) {
    log(`Workflow "${WORKFLOW}" exists`);
    return;
  }
  const resolutions = await call('GET', '/rest/api/3/resolution');
  const done = resolutions.find((r) => r.name === DONE_RESOLUTION);
  if (!done) throw new Error(`No resolution named "${DONE_RESOLUTION}"`);

  // A status that already exists keeps its own category: statuses are global, and changing one would change other projects.
  const statuses = [];
  for (const [name, category] of STATUSES) {
    const existing = await findStatus(call, name);
    statuses.push({
      id: existing?.id,
      name: existing?.name ?? name,
      statusCategory: existing?.statusCategory ?? category,
      statusReference: existing?.id ?? crypto.randomUUID(),
      description: existing?.description ?? '',
    });
  }
  const doneStatus = statuses.find((s) => s.name.toLowerCase() === DONE_STATUS.toLowerCase());
  if (doneStatus.statusCategory !== 'DONE') {
    throw new Error(`The site's "${DONE_STATUS}" status is in the ${doneStatus.statusCategory} category; the demo needs it to be a Done status.`);
  }
  const resolution = (value) => ({ ruleKey: 'system:update-field', parameters: { field: 'resolution', value, mode: '' } });
  const doneRef = doneStatus.statusReference;
  await call('POST', '/rest/api/3/workflows/create', {
    scope: { type: 'GLOBAL' },
    statuses: statuses.map(({ id, ...rest }) => (id ? { id, ...rest } : rest)),
    workflows: [{
      name: WORKFLOW,
      description: `Crew Compass demo. "${DONE_STATUS}" sets the resolution; every other transition clears it.`,
      startPointLayout: { x: -100, y: -150 },
      statuses: statuses.map((s, i) => ({ statusReference: s.statusReference, properties: {}, layout: { x: 120 + i * 200, y: 0 } })),
      transitions: [
        { id: '1', name: 'Create', type: 'INITIAL', toStatusReference: statuses[0].statusReference, links: [], actions: [], validators: [], triggers: [], properties: {} },
        ...statuses.map((s, i) => ({
          id: String(11 + i * 10),
          name: s.name,
          type: 'GLOBAL',
          toStatusReference: s.statusReference,
          links: [],
          actions: [resolution(s.statusReference === doneRef ? done.id : '')],
          validators: [],
          triggers: [],
          properties: {},
        })),
      ],
    }],
  });
  log(`Workflow "${WORKFLOW}" created with statuses ${STATUSES.map(([n]) => n).join(', ')}`);
}

/** Point the work type at the workflow, mapping the template's statuses by category. */
async function ensureWorkflowScheme(call, project, issueType) {
  const { values } = await call('GET', `/rest/api/3/workflowscheme/project?projectId=${project.id}`);
  const scheme = values[0].workflowScheme;
  if (scheme.issueTypeMappings?.[issueType.id] === WORKFLOW) {
    log(`${ISSUE_TYPE} already uses "${WORKFLOW}"`);
    return;
  }
  const current = (await call('GET', `/rest/api/3/project/${project.key}/statuses`)).find((t) => t.id === issueType.id);
  const target = {};
  for (const [name, category] of STATUSES) target[category] ??= (await findStatus(call, name)).id;
  const byCategory = { new: target.TODO, indeterminate: target.IN_PROGRESS, done: target.DONE };
  const statusMappings = current.statuses
    .filter((s) => !Object.values(target).includes(s.id))
    .map((s) => ({ issueTypeId: issueType.id, statusId: s.id, newStatusId: byCategory[s.statusCategory.key] }));

  await call('PUT', `/rest/api/3/workflowscheme/${scheme.id}/issuetype/${issueType.id}`, {
    issueType: issueType.id,
    workflow: WORKFLOW,
    updateDraftIfNeeded: true,
  });
  const task = await call('POST', `/rest/api/3/workflowscheme/${scheme.id}/draft/publish`, { statusMappings });
  if (task?.self) await waitForTask(call, task.self);
  log(`${ISSUE_TYPE} switched to "${WORKFLOW}"`);
}

async function ensureOptions(call, fieldId, def) {
  const contexts = await allPages(call, `/rest/api/3/field/${fieldId}/context`);
  if (!contexts.length) throw new Error(`Field "${def.name}" has no context`);
  const base = `/rest/api/3/field/${fieldId}/context/${contexts[0].id}/option`;
  const existing = await allPages(call, base);
  const parents = new Map(existing.filter((o) => !o.optionId).map((o) => [o.value, o.id]));

  const wantedParents = Array.isArray(def.options) ? def.options : Object.keys(def.options);
  const missingParents = wantedParents.filter((v) => !parents.has(v));
  if (missingParents.length) {
    const { options } = await call('POST', base, { options: missingParents.map((value) => ({ value, disabled: false })) });
    for (const o of options) parents.set(o.value, o.id);
  }
  let added = missingParents.length;
  if (!Array.isArray(def.options)) {
    for (const [parent, children] of Object.entries(def.options)) {
      const parentId = parents.get(parent);
      const have = new Set(existing.filter((o) => o.optionId === parentId).map((o) => o.value));
      const missing = children.filter((c) => !have.has(c));
      if (missing.length) await call('POST', base, { options: missing.map((value) => ({ value, optionId: parentId, disabled: false })) });
      added += missing.length;
    }
  }
  log(`  options for "${def.name}": ${added ? `${added} added` : 'complete'}`);
}

async function ensureFields(call) {
  const all = await call('GET', '/rest/api/3/field');
  const ids = {};
  for (const def of FIELDS) {
    const sameName = all.filter((f) => f.custom && f.name === def.name);
    let field = sameName.find((f) => f.schema?.custom === T + def.type);
    if (field) {
      log(`Field "${def.name}" exists (${field.id})`);
    } else if (sameName.length) {
      throw new Error(`A field named "${def.name}" exists with another type (${sameName.map((f) => f.schema?.custom).join(', ')}). Rename it, or change the field names in demo/lib/jira-setup.mjs and on the policy page.`);
    } else {
      field = await call('POST', '/rest/api/3/field', { name: def.name, type: T + def.type, searcherKey: T + def.searcher });
      log(`Field "${def.name}" created (${field.id})`);
    }
    ids[def.name] = field.id;
    await ensureOptions(call, field.id, def);
  }
  return ids;
}

/** Add the fields to every screen the work type uses in this project (create, edit, view). */
async function ensureOnScreens(call, project, issueType, fieldIds) {
  const { values } = await call('GET', `/rest/api/3/issuetypescreenscheme/project?projectId=${project.id}`);
  const itssId = values[0].issueTypeScreenScheme.id;
  const mappings = await allPages(call, `/rest/api/3/issuetypescreenscheme/mapping?issueTypeScreenSchemeId=${itssId}`);
  const mapping = mappings.find((m) => m.issueTypeId === issueType.id) ?? mappings.find((m) => m.issueTypeId === 'default');
  const { values: schemes } = await call('GET', `/rest/api/3/screenscheme?id=${mapping.screenSchemeId}`);
  const screenIds = [...new Set(Object.values(schemes[0].screens))];

  for (const screenId of screenIds) {
    const tabs = await call('GET', `/rest/api/3/screens/${screenId}/tabs`);
    const onScreen = new Set();
    for (const tab of tabs) {
      for (const f of await call('GET', `/rest/api/3/screens/${screenId}/tabs/${tab.id}/fields`)) onScreen.add(f.id);
    }
    const missing = Object.values(fieldIds).filter((id) => !onScreen.has(id));
    for (const id of missing) await call('POST', `/rest/api/3/screens/${screenId}/tabs/${tabs[0].id}/fields`, { fieldId: id });
    log(`Screen ${screenId}: ${missing.length ? `${missing.length} fields added` : 'complete'}`);
  }
}

async function ensureRequestType(call, projectKey, issueType) {
  const desk = await call('GET', `/rest/servicedeskapi/servicedesk/projectKey:${projectKey}`);
  const page = await call('GET', `/rest/servicedeskapi/servicedesk/${desk.id}/requesttype?limit=100`);
  if (page.values.some((r) => r.name === REQUEST_TYPE)) {
    log(`Request type "${REQUEST_TYPE}" exists`);
    return;
  }
  await call('POST', `/rest/servicedeskapi/servicedesk/${desk.id}/requesttype`, {
    name: REQUEST_TYPE,
    description: 'Something in a store is broken: till, scale, fridge, network, printer...',
    helpText: 'Pick the store and the equipment.',
    issueTypeId: issueType.id,
  });
  log(`Request type "${REQUEST_TYPE}" created`);
}

export async function setupJira({ call }, { projectKey }) {
  const project = await ensureProject(call, projectKey);
  const issueType = issueTypeOf(project);
  await ensureWorkflow(call);
  await ensureWorkflowScheme(call, project, issueType);
  const fieldIds = await ensureFields(call);
  await ensureOnScreens(call, project, issueType, fieldIds);
  await ensureRequestType(call, projectKey, issueType);
}

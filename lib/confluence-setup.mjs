/**
 * Creates the demo's Confluence space and the two pages Crew Compass reads,
 * from the Markdown files in demo/aisle-be-back, and labels them.
 * Re-running updates the pages to the files' current content (Confluence keeps the old versions).
 */
import { readFileSync } from 'node:fs';
import { log } from './atlassian.mjs';
import { markdownToAdf, splitTitle } from './markdown-to-adf.mjs';

/**
 * The labels Crew Compass looks for. Kept here, not imported from the app, so
 * the demo folder works on its own; a test checks they match the app's.
 */
export const POLICY_PAGE_LABEL = 'crew-compass-policy';
export const LOCATIONS_PAGE_LABEL = 'crew-compass-locations';

export const SPACE_NAME = 'Aisle Be Back Store Support';

export const PAGES = [
  { file: 'routing-policy.md', label: POLICY_PAGE_LABEL },
  { file: 'locations.md', label: LOCATIONS_PAGE_LABEL },
];

/** A page file's title and ADF body. The policy page's "Jira project" setting follows --project. */
export function pageContent(file, { projectKey }) {
  let markdown = readFileSync(new URL(`../aisle-be-back/${file}`, import.meta.url), 'utf8');
  if (file === 'routing-policy.md') {
    const setting = /^\| Jira project \| [^|]* \|$/m;
    if (!setting.test(markdown)) throw new Error('routing-policy.md has no "| Jira project | ... |" row');
    markdown = markdown.replace(setting, `| Jira project | ${projectKey} |`);
  }
  const { title, body } = splitTitle(markdown);
  return { title, doc: markdownToAdf(body) };
}

async function ensureSpace(call, key) {
  const found = await call('GET', `/wiki/api/v2/spaces?keys=${encodeURIComponent(key)}`);
  if (found.results?.length) {
    log(`Space ${key} exists ("${found.results[0].name}")`);
    return found.results[0];
  }
  const space = await call('POST', '/wiki/api/v2/spaces', { key, name: SPACE_NAME });
  log(`Space ${key} created`);
  return space;
}

async function upsertPage(call, space, { title, doc }) {
  const body = { representation: 'atlas_doc_format', value: JSON.stringify(doc) };
  const found = await call('GET', `/wiki/api/v2/spaces/${space.id}/pages?title=${encodeURIComponent(title)}&status=current`);
  const existing = found.results?.[0];
  if (!existing) {
    const page = await call('POST', '/wiki/api/v2/pages', { spaceId: space.id, status: 'current', title, body });
    log(`Page "${title}" created`);
    return page;
  }
  const current = await call('GET', `/wiki/api/v2/pages/${existing.id}`);
  const page = await call('PUT', `/wiki/api/v2/pages/${existing.id}`, {
    id: existing.id,
    status: 'current',
    title,
    body,
    version: { number: current.version.number + 1, message: 'Updated by demo/setup.mjs' },
  });
  log(`Page "${title}" updated`);
  return page;
}

async function ensureLabel(call, pageId, label) {
  await call('POST', `/wiki/rest/api/content/${pageId}/label`, [{ prefix: 'global', name: label }]);
}

export async function setupConfluence({ call, site }, { spaceKey, projectKey }) {
  const space = await ensureSpace(call, spaceKey);
  for (const { file, label } of PAGES) {
    const page = await upsertPage(call, space, pageContent(file, { projectKey }));
    await ensureLabel(call, page.id, label);
    log(`  labelled "${label}": ${site}/wiki/spaces/${spaceKey}/pages/${page.id}`);
  }
}

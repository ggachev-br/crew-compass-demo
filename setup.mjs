#!/usr/bin/env node
/**
 * Sets up the Aisle Be Back demo on an Atlassian site: a Jira Service Management
 * project with fields and tickets, and a Confluence space with the two pages
 * Crew Compass reads. Safe to re-run. See demo/README.md.
 *
 *   node demo/setup.mjs --env <file> [--project ABB] [--space ABB] [--only jira,confluence,tickets]
 */
import { loadCredentials, client, log } from './lib/atlassian.mjs';
import { setupJira } from './lib/jira-setup.mjs';
import { setupConfluence } from './lib/confluence-setup.mjs';
import { seedTickets } from './lib/seed-tickets.mjs';

const STEPS = ['jira', 'confluence', 'tickets'];

function option(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
}

async function main() {
  const projectKey = option('project', 'ABB').toUpperCase();
  const spaceKey = option('space', 'ABB').toUpperCase();
  const only = option('only', STEPS.join(',')).split(',').map((s) => s.trim());
  const unknown = only.filter((s) => !STEPS.includes(s));
  if (unknown.length) throw new Error(`Unknown step(s): ${unknown.join(', ')}. Steps: ${STEPS.join(', ')}.`);
  if (!/^[A-Z][A-Z0-9]{1,9}$/.test(projectKey)) throw new Error(`"${projectKey}" is not a valid Jira project key.`);

  const atlassian = client(loadCredentials());
  log(`Site: ${atlassian.site}  project: ${projectKey}  space: ${spaceKey}  steps: ${only.join(', ')}\n`);

  if (only.includes('jira')) await setupJira(atlassian, { projectKey });
  if (only.includes('confluence')) await setupConfluence(atlassian, { spaceKey, projectKey });
  if (only.includes('tickets')) await seedTickets(atlassian, { projectKey });

  log('\nDone. In Rovo chat, pick Crew Compass and ask: "Is the Crew Compass setup correct?"');
}

main().catch((error) => {
  const cause = error.cause ? ` (${error.cause.code ?? error.cause.message ?? error.cause})` : '';
  console.error(`\nSetup stopped: ${error.message}${cause}`);
  process.exitCode = 1;
});

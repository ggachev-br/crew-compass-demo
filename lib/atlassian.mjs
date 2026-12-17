/**
 * Minimal Jira and Confluence Cloud REST client for the demo setup.
 *
 * Credentials come from the environment, or from an env file passed with --env:
 *   ATLASSIAN_SITE=https://your-site.atlassian.net
 *   ATLASSIAN_EMAIL=you@example.com
 *   ATLASSIAN_API_TOKEN=...   (https://id.atlassian.com/manage-profile/security/api-tokens)
 * There is deliberately no default file, so the demo never lands on a site by accident.
 */
import { readFileSync } from 'node:fs';

const REQUIRED = ['ATLASSIAN_SITE', 'ATLASSIAN_EMAIL', 'ATLASSIAN_API_TOKEN'];

function readEnvFile(path) {
  const env = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const at = line.indexOf('=');
    if (at > 0 && !line.trimStart().startsWith('#')) env[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return env;
}

/** Credentials from --env <file> if given, else from the environment. */
export function loadCredentials(argv = process.argv, environment = process.env) {
  const i = argv.indexOf('--env');
  const source = i > 0 ? readEnvFile(argv[i + 1]) : environment;
  const missing = REQUIRED.filter((key) => !source[key]);
  if (missing.length) {
    throw new Error(`${missing.join(', ')} missing. Pass --env <file> or set them in the environment (see the README next to setup.mjs).`);
  }
  const site = source.ATLASSIAN_SITE.trim().replace(/\/+$/, '');
  return {
    site: /^https?:\/\//.test(site) ? site : `https://${site}`,
    auth: 'Basic ' + Buffer.from(`${source.ATLASSIAN_EMAIL}:${source.ATLASSIAN_API_TOKEN}`).toString('base64'),
  };
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export class HttpError extends Error {
  constructor(method, path, status, detail) {
    super(`${method} ${path} -> HTTP ${status}: ${detail}`);
    this.status = status;
  }
}

/** A client bound to one site: `call(method, path, body)` returns parsed JSON or null, and throws HttpError on a non-2xx status. */
export function client({ site, auth }) {
  async function call(method, path, body) {
    const res = await fetch(site + path, {
      method,
      headers: {
        Authorization: auth,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-ExperimentalApi': 'opt-in',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const json = text ? safeJson(text) : null;
    if (!res.ok) {
      const detail = json ? JSON.stringify(json.errorMessages?.length ? json.errorMessages : json.errors ?? json.message ?? json) : text;
      throw new HttpError(method, path, res.status, detail);
    }
    return json;
  }
  return { site, call };
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const log = (...parts) => console.log(...parts);

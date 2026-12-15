import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { origin } from '../src/catalog.mjs';
import { integrations } from './config.mjs';

const { key } = integrations(JSON.parse(readFileSync('ops/public.json')));
const host = new URL(origin).hostname;
const read = path => readFileSync(path, 'utf8');

export function pages(dir) {
  const result = new Map();
  for (const [, url] of read(dir + '/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const { pathname } = new URL(url);
    if (url !== origin + pathname || !/^\/(?:[a-z0-9-]+\/)*$/.test(pathname)) throw Error('Unsafe sitemap URL');
    const html = read(dir + pathname + 'index.html');
    if (!html.includes('rel="canonical" href="' + url + '"')) throw Error('Missing canonical ' + url);
    result.set(url, html);
  }
  if (!result.size) throw Error('Empty sitemap');
  return result;
}

export function changes(previous, current) {
  // Consent controls and release numbers alone do not change search content.
  const normalize = html => html?.replace(/Utility Atlas · v[\d.]+/, 'Utility Atlas')
    .replace(/<div id="analytics"[^>]*>[\s\S]*?<\/div>\s*<script type="module" src="\/measure.mjs"><\/script>/, '')
    .replace(/>\s+</g, '><');
  return [...new Set([...previous.keys(), ...current.keys()])].filter(url =>
    normalize(previous.get(url)) !== normalize(current.get(url)));
}

async function notify() {
  const current = pages('public');
  const previous = pages(process.argv[2]);
  // The first integration follows a complete site launch. Subsequent pushes send deltas only.
  const launch = !existsSync(process.argv[2] + '/' + key + '.txt') && process.env.BEFORE === '13d3e8cc3b29a2fa89e2c2f9853daa41e7aee857';
  const urlList = launch ? [...current.keys()] : changes(previous, current);
  console.log('IndexNow candidates', urlList);
  if (!urlList.length || !process.argv.includes('--submit')) return;
  if (process.env.GITHUB_EVENT_NAME !== 'push' || process.env.GITHUB_REF !== 'refs/heads/main' ||
      process.env.GITHUB_REPOSITORY !== 'cltstl543/utility-atlas' || process.env.GITHUB_RUN_ATTEMPT !== '1')
    throw Error('Only the original production push may submit');
  const keyLocation = origin + '/' + key + '.txt';
  const options = () => ({ signal: AbortSignal.timeout(12000), redirect: 'error', headers: { 'User-Agent': 'UtilityAtlas-ReleaseCheck/1.0' } });
  const proof = await fetch(keyLocation, options());
  if (!proof.ok || (await proof.text()).trim() !== key) throw Error('Pending proof file, no submission');
  for (const url of urlList) {
    const r = await fetch(url, options());
    if (current.has(url) ? r.status !== 200 || await r.text() !== current.get(url) : ![404, 410].includes(r.status))
      throw Error('Not live yet: ' + url);
  }
  const r = await fetch('https://www.bing.com/indexnow', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation, urlList })
  });
  console.log('IndexNow HTTP', r.status, 'URLs', urlList.length);
  if (![200, 202].includes(r.status)) throw Error('Check Bing IndexNow status before any retry');
  console.log(r.status === 202 ? 'Received pending verification' : 'Received', '— indexing is unknown');
}
if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await notify();

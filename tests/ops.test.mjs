import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { week, metrics, bingDate, searchStats } from '../ops/search.mjs';
import { integrations } from '../ops/config.mjs';
import { pages, changes } from '../ops/indexnow.mjs';
import { origin } from '../src/catalog.mjs';

test('only public identifiers are rendered and a proof file is served', () => {
  const config = JSON.parse(readFileSync('ops/public.json'));
  const { key, meta, beacon } = integrations(config);
  assert.equal(readFileSync('public/' + key + '.txt', 'utf8'), key);
  assert.ok(readFileSync('public/index.html', 'utf8').includes(meta));
  assert.equal(existsSync('public/measure.mjs'), Boolean(beacon));
  assert.throws(() => integrations({ ...config, googleVerification: '"><script>' }));
  assert.throws(() => integrations({ ...config, indexNowKey: '../out' }));
});

test('IndexNow ignores unchanged pages and version-only footer changes', () => {
  const original = pages('public');
  const updated = new Map(original);
  const home = origin + '/';
  const next = home + 'new/';
  updated.set(home, original.get(home).replace('v1.0.0', 'v1.2.3'));
  assert.deepEqual(changes(original, updated), []);
  updated.set(home, original.get(home).replace('Developer calculators', 'New calculators'));
  updated.delete(home + 'about/');
  updated.set(next, 'new');
  assert.deepEqual(changes(original, updated), [home, home + 'about/', next]);
});

test('last complete week across a year boundary, dates and missing reports', () => {
  const days = week(new Date('2027-01-07T03:23:00Z'));
  assert.equal(days[0], '2026-12-28');
  assert.equal(days.at(-1), '2027-01-03');
  assert.equal(bingDate('/Date(1316156400000-0700)/'), '2011-09-16');
  const rows = days.map(date => ({ date, clicks: 0, impressions: 2 }));
  assert.deepEqual(metrics(rows, days), { clicks: 0, impressions: 14 });
  assert.deepEqual(metrics(rows.slice(1), days), {});
  assert.deepEqual(metrics([...rows, rows[0]], days), {});
});

test('public reports never call private APIs or submit sitemaps', async t => {
  const prior = process.env.GITHUB_ACTIONS;
  process.env.GITHUB_ACTIONS = 'true';
  t.after(() => {
    if (prior === undefined) delete process.env.GITHUB_ACTIONS;
    else process.env.GITHUB_ACTIONS = prior;
  });
  const network = t.mock.method(globalThis, 'fetch', () => { throw Error(); });
  assert.deepEqual(await searchStats([], [], true), { google: {}, bing: {} });
  assert.equal(network.mock.callCount(), 0);
});

test('private reporting uses only fixed endpoints, verifies search coverage and submits only on request', async t => {
  const env = { ...process.env };
  t.after(() => {
    for (const name of ['GITHUB_ACTIONS', 'GSC_ACCESS_TOKEN', 'BING_WEBMASTER_KEY']) {
      if (env[name] === undefined) delete process.env[name];
      else process.env[name] = env[name];
    }
  });
  delete process.env.GITHUB_ACTIONS;
  process.env.GSC_ACCESS_TOKEN = 'offline';
  process.env.BING_WEBMASTER_KEY = 'offline';
  const days = week(new Date('2026-12-14'));
  const stamp = date => '/Date(' + Date.parse(date) + ')/';
  const submissions = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const u = new URL(url);
    assert.ok(['searchconsole.googleapis.com','ssl.bing.com'].includes(u.hostname));
    if (url.includes('SubmitFeed') || options.method === 'PUT') {
      submissions.push(u.pathname);
      return new Response('');
    }
    if (url.includes('searchAnalytics')) return Response.json({ rows: days.map(d => ({ keys: [d], clicks: 1, impressions: 2 })) });
    if (url.includes('index:inspect')) return Response.json({ inspectionResult: { indexStatusResult: { verdict: 'PASS' } } });
    if (url.includes('GetRankAndTrafficStats')) return Response.json({ d: days.map(d => ({ Date: stamp(d), Clicks: 0, Impressions: 1 })) });
    if (url.includes('GetCrawlStats')) return Response.json({ d: [{ Date: stamp(days[6]), InIndex: 1 }] });
    return Response.json({ permissionLevel: 'siteOwner' });
  });
  const result = await searchStats(days, [origin + '/']);
  assert.deepEqual(result.google, { clicks: 7, impressions: 14, indexed: 1 });
  assert.deepEqual(result.bing, { clicks: 0, impressions: 7, indexed: '1 (' + days[6] + ')' });
  assert.equal(submissions.length, 0);
  await searchStats(days, [origin + '/'], true);
  assert.equal(submissions.length, 2);
});

test('analytics controls are opt-in and do not trigger bulk IndexNow notifications', () => {
  const config = JSON.parse(readFileSync('ops/public.json'));
  assert.throws(() => integrations({ ...config, cloudflareWebAnalytics: 'bad"token' }));
  const { beacon } = integrations(config);
  const current = pages('public');
  const previous = new Map();
  for (const [url, html] of current) {
    assert.equal(html.includes('id="analytics" class="wrap" hidden'), Boolean(beacon));
    assert.equal(html.includes('src="/measure.mjs"'), Boolean(beacon));
    assert.doesNotMatch(html, /data-cf-beacon|cloudflareinsights\.com/);
    if (beacon) assert.ok(html.includes('data-site="' + beacon + '"'));
    previous.set(url, html.replace(/<div id="analytics"[\s\S]+?<\/footer>/, '</footer>'));
  }
  assert.deepEqual(changes(previous, current), []);
  assert.doesNotMatch(readFileSync('public/404.html', 'utf8'), /measure\.mjs|share-view/);
  assert.equal(readFileSync('public/privacy/index.html', 'utf8').includes('Optional analytics'), Boolean(beacon));
  assert.equal(readFileSync('public/_headers', 'utf8').includes("connect-src 'none'"), !beacon);
});

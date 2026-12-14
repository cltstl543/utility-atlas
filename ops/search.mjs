import { origin } from '../src/catalog.mjs';

const site = origin + '/';
const feed = site + 'sitemap.xml';
const api = 'https://searchconsole.googleapis.com/';
const property = api + 'webmasters/v3/sites/' + encodeURIComponent(site);

export function week(date) {
  const monday = new Date(date);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7 - 7);
  return Array.from({ length: 7 }, (_, i) =>
    new Date(monday.getTime() + i * 86400000).toISOString().slice(0, 10));
}

export function metrics(rows, dates) {
  // An omitted date can mean that reporting is incomplete. Never invent a zero.
  const selected = rows.filter(r => dates.includes(r.date));
  if (selected.length !== 7 || new Set(selected.map(r => r.date)).size !== 7) return {};
  const totals = {};
  for (const key of ['clicks', 'impressions']) {
    if (selected.every(r => Number.isSafeInteger(r[key]) && r[key] >= 0))
      totals[key] = selected.reduce((sum, row) => sum + row[key], 0);
  }
  return totals;
}

export function bingDate(raw) {
  const match = /^\/Date\((\d+)([+-])?(\d{2})?(\d{2})?\)\/$/.exec(raw);
  if (!match) return '';
  const minutes = ((Number(match[3]) || 0) * 60 + (Number(match[4]) || 0)) * (match[2] === '-' ? -1 : 1);
  return new Date(Number(match[1]) + minutes * 60000).toISOString().slice(0, 10);
}

async function request(url, method, body, token) {
  const response = await fetch(url, {
    method, redirect: 'error', signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) throw Error('Search API unavailable');
  const data = await response.text();
  return data ? JSON.parse(data) : {};
}

export async function searchStats(dates, urls, submit = false) {
  const google = {}, bing = {};
  // Never load personal reporting credentials in a public workflow.
  if (process.env.GITHUB_ACTIONS) return { google, bing };
  const token = process.env.GSC_ACCESS_TOKEN;
  const key = process.env.BING_WEBMASTER_KEY;
  if (token) {
    try {
      const access = await request(property, 'GET', null, token);
      if (!['siteOwner', 'siteFullUser', 'siteRestrictedUser'].includes(access.permissionLevel)) throw Error();
      if (submit) {
        await request(property + '/sitemaps/' + encodeURIComponent(feed), 'PUT', null, token);
        google.submitted = true;
      }
      const result = await request(property + '/searchAnalytics/query', 'POST', {
        startDate: dates[0], endDate: dates.at(-1), dimensions: ['date'], type: 'web', dataState: 'final'
      }, token);
      Object.assign(google, metrics((result.rows || []).map(r => ({ ...r, date: r.keys[0] })), dates));
      let indexed = 0;
      for (const inspectionUrl of urls.slice(0, 50)) {
        const data = await request(api + 'v1/urlInspection/index:inspect', 'POST', { siteUrl: site, inspectionUrl }, token);
        const verdict = data.inspectionResult?.indexStatusResult?.verdict;
        if (verdict === 'PASS') indexed++;
        else if (!['FAIL', 'NEUTRAL'].includes(verdict)) throw Error();
      }
      if (urls.length && urls.length <= 50) google.indexed = indexed;
    } catch { console.error('Google data incomplete. Verify access, quotas and property.'); }
  }
  if (key) {
    const endpoint = name => 'https://ssl.bing.com/webmaster/api.svc/json/' + name + '?apikey=' + encodeURIComponent(key);
    const get = name => request(endpoint(name) + '&siteUrl=' + encodeURIComponent(site), 'GET');
    try {
      if (submit) {
        const response = await request(endpoint('SubmitFeed'), 'POST', { siteUrl: site, feedUrl: feed });
        if (response.ErrorCode || response.Message) throw Error();
        bing.submitted = true;
      }
      const stats = await get('GetRankAndTrafficStats');
      Object.assign(bing, metrics(stats.d.map(r => ({
        date: bingDate(r.Date), impressions: r.Impressions, clicks: r.Clicks
      })), dates));
      const crawl = await get('GetCrawlStats');
      const last = crawl.d.map(r => ({ date: bingDate(r.Date), count: r.InIndex }))
        .filter(r => r.date && Number.isSafeInteger(r.count) && r.count >= 0)
        .sort((a, b) => a.date.localeCompare(b.date)).at(-1);
      if (last) bing.indexed = last.count + ' (' + last.date + ')';
    } catch { console.error('Bing data incomplete. Verify access, quotas and property.'); }
  }
  return { google, bing };
}

import { readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { origin } from '../src/catalog.mjs';

const base = process.env.ATLAS_URL || origin;
const { indexNowKey, cloudflareWebAnalytics } = JSON.parse(readFileSync('ops/public.json'));
const checks = [
  ['/' + indexNowKey + '.txt', 'text/plain', indexNowKey + '.txt'],
  ['/', 'text/html', 'index.html'],
  ['/api-token-cost/', 'text/html', 'api-token-cost/index.html'],
  ...(cloudflareWebAnalytics ? [
    ['/measure.mjs', 'javascript', 'measure.mjs'],
    ['/privacy/', 'text/html', 'privacy/index.html']
  ] : []),
  ['/app.mjs', 'javascript', 'app.mjs'],
  ['/math.mjs', 'javascript', 'math.mjs'],
  ['/style.css', 'text/css', 'style.css'],
  ['/sitemap.xml', 'xml', 'sitemap.xml'],
  ['/robots.txt', 'text/plain', 'robots.txt'],
  ['/atlas-health-missing/', 'text/html', '404.html']
];

// Workers returns the custom 404 page only for navigations. Node fetch
// overrides Sec-Fetch-Mode with "cors", so send it with the HTTP client.
function request(path, html) {
  const url = new URL(path, base);
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    client.get(url, {
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'UtilityAtlas-Health/1.0',
        ...(html ? { 'Sec-Fetch-Mode': 'navigate', Accept: 'text/html' } : {})
      }
    }, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { body += chunk; });
      response.on('error', reject);
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body }));
    }).on('error', reject);
  });
}

for (const [path, type, local] of checks) {
  try {
    const response = await request(path, type === 'text/html');
    const expected = readFileSync('public/' + local, 'utf8');
    const actual = response.body;
    const contentType = response.headers['content-type'] || '';
    const missing = local === '404.html';
    if (response.status !== (missing ? 404 : 200) || !contentType.includes(type))
      throw Error('Unexpected HTTP ' + response.status + ' ' + contentType);
    if (base === origin && !missing && type === 'text/html' && /noindex/i.test(response.headers['x-robots-tag'] || ''))
      throw Error('Production HTML has a noindex header');
    if (cloudflareWebAnalytics && type === 'text/html' && !missing) {
      const csp = response.headers['content-security-policy'] || '';
      if (!csp.includes("script-src 'self' https://static.cloudflareinsights.com/beacon.min.js") ||
          !csp.includes('connect-src https://cloudflareinsights.com/cdn-cgi/rum') ||
          actual.includes('data-cf-beacon'))
        throw Error('Unexpected analytics policy or automatic injection');
    }
    // Cloudflare can append its own robots rules and local Wrangler injects a reload script.
    const matches = local === 'robots.txt' ? actual.includes('Sitemap: ' + origin + '/sitemap.xml')
      : type === 'text/html' ? actual.includes(expected.split('<body>')[1].split('</body>')[0]) && (base !== origin || actual === expected)
      : actual === expected;
    if (!matches) throw Error('HTTP ' + response.status + ' but content differs from this build');
    console.log(response.status, path, 'matches');
  } catch (error) {
    console.error(path, error.message, error.cause?.message ?? '');
    process.exitCode = 1;
  }
}

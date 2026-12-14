import { readFileSync } from 'node:fs';
import { origin } from '../src/catalog.mjs';

const base = process.env.ATLAS_URL || origin;
const checks = [
  ['/', 'text/html', 'index.html'],
  ['/api-token-cost/', 'text/html', 'api-token-cost/index.html'],
  ['/app.mjs', 'javascript', 'app.mjs'],
  ['/math.mjs', 'javascript', 'math.mjs'],
  ['/style.css', 'text/css', 'style.css'],
  ['/sitemap.xml', 'xml', 'sitemap.xml'],
  ['/robots.txt', 'text/plain', 'robots.txt'],
  ['/atlas-health-missing/', 'text/html', '404.html']
];
for (const [path, type, local] of checks) {
  try {
    const response = await fetch(new URL(path, base), {
      redirect: 'manual', signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'UtilityAtlas-Health/1.0' }
    });
    const expected = readFileSync('public/' + local, 'utf8');
    const actual = await response.text();
    const contentType = response.headers.get('content-type') || '';
    const missing = local === '404.html';
    if (response.status !== (missing ? 404 : 200) || !contentType.includes(type))
      throw Error('Unexpected HTTP ' + response.status + ' ' + contentType);
    // Cloudflare can append its own robots rules and local Wrangler injects a reload script.
    const matches = local === 'robots.txt' ? actual.includes('Sitemap: ' + origin + '/sitemap.xml')
      : type === 'text/html' ? actual.includes(expected.split('<body>')[1].split('</body>')[0])
      : actual === expected;
    if (!matches) throw Error('HTTP ' + response.status + ' but content differs from this build');
    console.log(response.status, path, 'matches');
  } catch (error) {
    console.error(path, error.message, error.cause?.message ?? '');
    process.exitCode = 1;
  }
}

import { mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tools, origin } from './src/catalog.mjs';
import { integrations } from './ops/config.mjs';
import { info } from './src/info.mjs';

process.chdir(import.meta.dirname);
const out = 'public';
const { meta, beacon, key } = integrations(JSON.parse(readFileSync('ops/public.json')));
const { version } = JSON.parse(readFileSync('package.json'));
const entries = Object.entries(tools);
const groups = [...new Set(Object.values(tools).map(tool => tool.group))];
const path = tool => '/' + tool.slug + '/';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const urls = [];
const icons = {
  api: 'M8 5 2 12l6 7m8-14 6 7-6 7M14 3l-4 18',
  transfer: 'M7 20V4m-5 5 5-5 5 5m5-5v16m-5-5 5 5 5-5',
  storage: 'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
  size: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  subscription: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M2 10h20M6 15h4',
  egress: 'M6 18a5 5 0 0 1 0-10 6.5 6.5 0 0 1 12.5 1A4.5 4.5 0 0 1 18 18M12 21V10m-4 4 4-4 4 4',
  video: 'M4 5h11v14H2V5h2m11 5 7-4v12l-7-4',
  requests: 'M2 13h5l3-9 4 16 3-9 2 2h3',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2'
};
const icon = key => `<svg class="${key}" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const name of ['mark.svg', 'map.svg', 'style.css', 'app.mjs', 'math.mjs', '_headers'])
  copyFileSync('src/' + name, out + '/' + name);

writeFileSync(out + '/' + key + '.txt', key);
if (beacon) {
  copyFileSync('src/measure.mjs', out + '/measure.mjs');
  const headers = readFileSync('src/_headers', 'utf8').replace("connect-src 'none'",
    "script-src 'self' https://static.cloudflareinsights.com/beacon.min.js; connect-src https://cloudflareinsights.com/cdn-cgi/rum");
  writeFileSync(out + '/_headers', headers);
  info.privacy.sections[3] = ['Optional analytics', 'We use Cloudflare Web Analytics to learn which pages people use and how quickly they load. It stays off unless you choose Share this page view in the footer. Cloudflare then processes your IP address, browser details, page path, performance data and any referring page the browser provides. We do not report calculator inputs or results. The beacon uses no analytics cookies or persistent visitor IDs. Your choice applies to this page only. Reload or leave to stop sharing. All tools work without analytics. We have no ads or affiliate links.'];
}

function page(route, title, description, body, type = 'WebPage', interactive = false) {
  const missing = route === '/404.html';
  const url = origin + route;
  if (!missing) urls.push(url);
  const schema = {
    '@context': 'https://schema.org', '@type': type, name: title, url, description, inLanguage: 'en',
    ...(type === 'WebApplication' ? {
      applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any',
      isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
    } : {})
  };
  const directory = missing ? out : out + route;
  mkdirSync(directory, { recursive: true });
  writeFileSync(missing ? out + route : directory + 'index.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}${title.includes('Utility Atlas') ? '' : ' | Utility Atlas'}</title>
<meta name="description" content="${escape(description)}">
${route === '/' ? meta : ''}
<meta name="theme-color" content="#11493e">
${missing ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<script type="application/ld+json">${JSON.stringify(schema)}</script>`}
<link rel="icon" href="/mark.svg">
<link rel="stylesheet" href="/style.css">
${interactive ? '<script type="module" src="/app.mjs"></script>' : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><nav class="wrap" aria-label="Main">
<a class="brand" href="/"><img src="/mark.svg" width="36" height="36" alt="">Utility Atlas</a>
<a href="/#tools">All tools</a><a href="/about/">About</a>
</nav></header>
<main id="main" class="wrap">${body}</main>
<footer><nav class="wrap" aria-label="Footer">
<span>Utility Atlas · v${version}</span>
<a href="/about/">About</a><a href="/privacy/">Privacy policy</a><a href="/terms/">Terms</a>
</nav>
${beacon && !missing ? `<div id="analytics" class="wrap" hidden>
<p id="share-note">Optional · Help us measure usage and load times. Cloudflare Web Analytics receives this page’s path, referrer, browser and network details. Your calculations stay private.</p>
<button type="button" id="share-view" aria-describedby="share-note" data-site="${beacon}">Share this page view</button>
<p role="status"></p>
</div>
<script type="module" src="/measure.mjs"></script>` : ''}
</footer>
</body></html>
`);
}

function card(key) {
  const tool = tools[key];
  return `<a id="${key}" href="${path(tool)}" class="card" data-group="${escape(tool.group)}">
    <span class="badge g${groups.indexOf(tool.group)}">${icon(key)}</span>${icon('arrow')}
    <h3>${tool.title}</h3><p>${tool.summary}</p></a>`;
}

page('/', 'Free developer calculators for APIs, files and costs', 'Plan API usage, estimate cloud and software costs, and convert data sizes with free browser calculators. No signup or file uploads.',
  `<section class="hero">
  <div class="eyebrow">${icon('lock')} Private by design</div>
  <h1>Developer calculators</h1>
  <p>Estimate costs, size files and plan API usage.<br>Everything runs in your browser.</p>
</section>
<section id="tools">
  <div class="toolbar"><h2 aria-live="polite">All tools <span>${entries.length}</span></h2>
    <div id="filters" role="group" aria-label="Filter tools" hidden>
    <button aria-pressed="true">All</button>
    ${groups.map(g => `<button value="${escape(g)}" aria-pressed="false">${escape(g)}</button>`).join('')}
    </div>
  </div>
  <div class="grid">${entries.map(([key]) => card(key)).join('\n')}</div>
</section>`, 'WebSite', true);

function field([name, value, kind = 'decimal'], i) {
  const mode = ['seats','count','days'].includes(kind) ? 'numeric' : 'decimal';
  return `<div><label for="n${i}">${name}</label>
    <input id="n${i}" type="text" inputmode="${mode}" autocomplete="off" required
      value="${value}" data-kind="${kind}" aria-describedby="n${i}-error${i >= 4 ? ' cache-error' : ''}">
    <span class="error" id="n${i}-error"></span></div>`;
}

for (const [key, tool] of entries) {
  page(path(tool), tool.extra ? tool.title + ' with prompt caching' : tool.title, tool.summary + ' See the formula and a worked example. Calculate locally without an account.',
    `<div class="detail">
    <a class="back" href="/#tools">← All tools</a>
    <h1>${tool.title}</h1><p>${tool.summary}</p>
    <noscript>Enable JavaScript to update results. The method and example below work without JavaScript.</noscript>
    <form data-tool="${key}" novalidate autocomplete="off">
      <div class="inputs">
        <div class="toolbar"><h2>Inputs</h2><button type="reset">Reset</button></div>
        ${tool.fields.map(field).join('\n')}
        ${tool.extra ? `<label class="cache"><input type="checkbox" id="enable-cache" aria-controls="cache-values"> Calculate prompt cache savings</label>
        <div id="cache-values" hidden>
          <small>Count reads and writes within total input. Use your own prices.</small>
          ${tool.extra.map((item, i) => field(item, i + tool.fields.length)).join('')}
          <span class="error" id="cache-error" role="alert"></span>
        </div>` : ''}
        <small>Use a point or comma for decimals. Omit thousands separators.</small>
      </div>
      <div class="results">
        <output aria-live="polite" aria-atomic="true" aria-label="Results"></output>
        <button type="button" id="copy" disabled>${icon('copy')} Copy results</button>
        <small role="status" id="message"></small>
      </div>
    </form>
    <p class="note">${icon('lock')} Values stay in your browser.</p>
    <article><h2>How it works</h2><p>${tool.method}</p>
    <h3>Example</h3><p>${tool.example}</p>
    ${tool.explanation ? `<h3>${tool.explanation[0]}</h3><p>${tool.explanation[1]}</p>` : ''}
    <h3>What to check</h3><p>${tool.tip}</p></article>
    <h2>Related tools</h2><div class="grid">${tool.related.map(card).join('')}</div>
    </div>`, 'WebApplication', true);
}

for (const [key, item] of Object.entries(info)) {
  page('/' + key + '/', item.title, item.description,
    `<article class="info"><a class="back" href="/">← Home</a><h1>${item.title}</h1>
    ${item.sections.map(([heading, text]) => `<h2>${heading}</h2><p>${text}</p>`).join('\n')}
    </article>`, key === 'about' ? 'AboutPage' : 'WebPage');
}
page('/404.html', 'Page not found', 'Find a calculator in the directory.',
  '<div class="info"><h1>Page not found</h1><a href="/">Browse all tools</a></div>');
writeFileSync(out + '/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
writeFileSync(out + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>\n`);
console.log('Built', urls.length, 'indexable pages for', origin);

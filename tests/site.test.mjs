import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { origin, tools } from '../src/catalog.mjs';
import { info } from '../src/info.mjs';

const read = path => readFileSync('public/' + path, 'utf8');
const files = new Set(readdirSync('public', { recursive: true }));
const pages = [...files].filter(f => f.endsWith('index.html'));
const routes = pages.map(f => '/' + f.replace(/index\.html$/, ''));
const unique = list => assert.equal(new Set(list).size, list.length);

test('every indexable route appears once in the sitemap', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(urls.sort(), routes.map(r => origin + r).sort());
  assert.equal(urls.length, Object.keys(tools).length + Object.keys(info).length + 1);
  assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.match(read('404.html'), /content="noindex"/);
});

test('unique metadata, correct canonical and valid JSON-LD', () => {
  const titles = [], descriptions = [];
  for (const route of routes) {
    const html = read(route.slice(1) + 'index.html');
    assert.equal(html.match(/<h1>/g)?.length, 1, route);
    titles.push(html.match(/<title>(.+)<\/title>/)[1]);
    descriptions.push(html.match(/name="description" content="([^"]+)"/)[1]);
    assert.ok(html.includes('rel="canonical" href="' + origin + route + '"'));
    const schema = JSON.parse(html.match(/type="application\/ld\+json">(.+)<\/script>/)[1]);
    assert.equal(schema.url, origin + route);
    if (html.includes('<form')) assert.equal(schema['@type'], 'WebApplication');
    assert.doesNotMatch(html, /noindex|<iframe|<script[^>]+src="https?:/);
  }
  unique(titles);
  unique(descriptions);
});

test('internal links, assets, fragments and form labels resolve', () => {
  for (const file of [...pages, '404.html']) {
    const html = read(file);
    unique([...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(link, origin + '/' + file);
      assert.equal(url.origin, origin, link);
      const target = url.pathname.slice(1) + (url.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok(files.has(target), file + ' → ' + link);
      if (url.hash) assert.ok(read(target).includes('id="' + url.hash.slice(1) + '"'), link);
    }
    for (const [, id] of html.matchAll(/<input id="([^"]+)"/g))
      assert.ok(html.includes('<label for="' + id + '"'), id);
  }
  for (const [, link] of read('style.css').matchAll(/url\(\/([^)]+)\)/g)) assert.ok(files.has(link));
  for (const [, link] of read('app.mjs').matchAll(/from '\.\/([^']+)'/g)) assert.ok(files.has(link));
});

test('homepage links to all tools and preserves original IDs', () => {
  for (const [key, tool] of Object.entries(tools))
    assert.ok(read('index.html').includes('id="' + key + '" href="/' + tool.slug + '/"'));
});

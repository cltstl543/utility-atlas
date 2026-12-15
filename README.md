# Utility Atlas

[Production address](https://utility-atlas.linshb0512.workers.dev/) · [部署与回滚](docs/operations.md) · [变现评估](docs/opportunities.csv)

Free browser calculators for API token costs, transfer time, cloud storage, data sizes, software subscriptions, bandwidth charges, video sizes and request volume. Values never need to leave the page. The production address may be running an earlier revision.

## Development

Use Node 24. There are no runtime packages, build dependencies, application secrets or databases.

```sh
npm test
python3 -m http.server 3000 --directory public --bind 127.0.0.1
```

Open <http://127.0.0.1:3000/> for a basic preview. For Workers routing and headers use `npx --yes wrangler@4.173.1 dev --local --port 8799` instead. Only put generated files in `public/`. The build replaces that directory.

- `src/catalog.mjs` holds stable IDs, English slugs, form fields, example inputs, explanations and related tools. `src/info.mjs` supplies the About, Privacy and Terms pages.
- `src/math.mjs` parses decimal input into integers scaled by one billion. Products and quotients retain their exact ratios until half-up formatting. Integer counts reject punctuation. Inputs allow up to 15 integral digits and 9 decimal places. A comma in a decimal field means a decimal separator.
- `build.mjs` renders HTML, JSON-LD, canonical links, sitemap and robots rules. It copies the small browser modules, CSS, two original SVGs and `_headers`. The deployment never serves the repository root.
- `src/app.mjs` handles filtering, original fragment bookmarks, inline validation, live results, reset and copy. No inputs have a form submission name. CSP blocks form submissions. When analytics is configured, the only external script and connection allowed are the Cloudflare beacon and its reporting endpoint.
- `tests/` covers examples, invalid inputs, rounding, local links, metadata, browser interactions and deployed files. The browser test is optional and separate from CI.

## Contributing

Use a branch and PR. To add a calculator, provide one catalog entry and matching calculation, then add a known result and boundary tests. Include the units, limitations and a worked example. Check the generated page on mobile. Keep the original URL stable.

For another language, preserve the calculation keys, separate translated copy, add locale-specific paths and self-canonicals, and link complete translations with reciprocal hreflang. Validate number entry and formatting for that locale. Only publish reviewed translations.

## Search and operations

[Search evidence and reporting guide](docs/growth.md) · [Demand hypotheses](docs/demand.csv) · [Commercial screening](docs/opportunities.csv) · [Sources](docs/sources.csv)

Use `npm run report` to compare the current build with production. Public Actions summaries omit private metrics. Only public ownership values belong in ops/public.json. Analytics requires a public site identifier and explicit consent on each page. Clear cloudflareWebAnalytics and rebuild to disable it site-wide.

After building with analytics enabled, run `python3 tests/analytics.py` with Playwright and Chromium. The offline test intercepts all requests. Set `BEACON_PATH` to a local copy of the official beacon.min.js to check the actual reporting payload as well. Never generate test events on the production site.

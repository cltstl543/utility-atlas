"""Offline Playwright test. BEACON_PATH may point to the official script saved locally."""
import json
import os
from pathlib import Path
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path('public')
token = json.loads(Path('ops/public.json').read_text())['cloudflareWebAnalytics']
assert token, 'Build with a public site identifier first'
origin = (root / 'sitemap.xml').read_text().split('<loc>')[1].split('</loc>')[0].rstrip('/')
vendor = 'https://static.cloudflareinsights.com/beacon.min.js'
endpoint = 'https://cloudflareinsights.com/cdn-cgi/rum'
source = os.environ.get('BEACON_PATH')
policy = (root / '_headers').read_text().split('Content-Security-Policy: ')[1].strip()
calls, errors, reports = [], [], []


def respond(route):
    req = route.request
    if req.url.startswith((origin + '/', 'https://preview.invalid/')):
        name = urlsplit(req.url).path.lstrip('/')
        if not name or name.endswith('/'):
            name += 'index.html'
        mime = {'.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.html': 'text/html'}
        route.fulfill(path=root / name, content_type=mime[Path(name).suffix],
                      headers={'Content-Security-Policy': policy, 'Referrer-Policy': 'no-referrer'})
    elif req.url == vendor:
        calls.append(req.url)
        route.fulfill(body=Path(source).read_text() if source else 'export {}', content_type='text/javascript',
                      headers={'Access-Control-Allow-Origin': '*'})
    elif req.url == endpoint and req.method == 'POST':
        reports.append(req.post_data)
        route.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*'})
    else:
        errors.append(req.url)
        route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    ctx = browser.new_context(offline=True, service_workers='block', viewport={'width': 320, 'height': 800})
    ctx.route('**/*', respond)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if 'Content Security Policy' in msg.text else None)
    panel = page.locator('#analytics')
    page.goto(origin)
    assert panel.is_hidden()
    # Simulate a visitor exclusively inside this offline, fully intercepted context.
    page.add_init_script("""Object.defineProperty(navigator,'webdriver',{value:false})""")
    for url in (origin + '/?source=test', origin + '/#tools', 'https://preview.invalid/'):
        page.goto(url)
        assert panel.is_hidden()
    for path in root.rglob('index.html'):
        page.goto(origin + '/' + path.relative_to(root).as_posix().removesuffix('index.html'))
        assert panel.is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.goto(origin + '/api-token-cost/')
    button = page.locator('#share-view')
    button.evaluate('b => b.click()')
    assert not calls and not reports
    page.locator('#n0').fill('83915372')
    button.click()
    page.wait_for_function("document.querySelector('#analytics [role=status]').textContent.includes('loaded')")
    assert calls == [vendor] and button.is_disabled()
    settings = json.loads(page.locator('script[type=module][data-cf-beacon]').get_attribute('data-cf-beacon'))
    assert settings == {'token': token, 'spa': False}
    if source:
        page.wait_for_timeout(600)
        assert reports and token in reports[0], [list(json.loads(r)) for r in reports]
        assert all('83915372' not in r and '83,915,372' not in r for r in reports)
        print('Intercepted locally:', list(json.loads(reports[0])))
    page.reload()
    assert button.is_enabled()
    for key, value in [('doNotTrack', '"1"'), ('globalPrivacyControl', 'true')]:
        extra = ctx.new_page()
        extra.add_init_script(f"""Object.defineProperty(navigator,'webdriver',{{value:false}})
            Object.defineProperty(navigator,'{key}',{{value:{value}}})""")
        extra.goto(origin)
        assert extra.locator('#analytics').is_hidden()
        extra.close()
    assert calls == [vendor] and not errors, errors
    browser.close()
    print('Offline consent checks passed. No network traffic sent.')

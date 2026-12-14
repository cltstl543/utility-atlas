"""Optional local checks. Run against Wrangler with Playwright and Chromium."""
from pathlib import Path
import os
import shutil
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8799'
axe = os.environ.get('AXE_PATH')
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(bypass_csp=bool(axe), permissions=['clipboard-read', 'clipboard-write'])
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(base + '/') else None)
    page.goto(base)
    assert page.locator('#filters').is_visible()
    page.get_by_role('button', name='Costs').click()
    assert page.locator('.card:visible').count() == 3
    page.get_by_role('button', name='All', exact=True).click()
    assert page.locator('.card:visible').count() == 8
    page.goto(base + '/#api')
    page.wait_for_url('**/api-token-cost/')
    assert '$0.18' in page.locator('output').inner_text()
    page.locator('#copy').click()
    page.wait_for_function("document.getElementById('message').textContent.includes('copied')")
    assert '$0.18' in page.evaluate('navigator.clipboard.readText()')
    page.locator('#enable-cache').check()
    page.locator('#n4').fill('60000')
    page.locator('#n6').fill('10000')
    assert '$0.1285' in page.locator('output').inner_text()
    page.locator('#n6').fill('50000')
    assert page.locator('#copy').is_disabled()
    assert 'cannot exceed' in page.locator('#cache-error').inner_text()
    page.locator('[type=reset]').click()
    page.locator('#cache-values').wait_for(state='hidden')
    assert '$0.18' in page.locator('output').inner_text()
    paths = sorted('/' + f.relative_to('public').as_posix().removesuffix('index.html')
                   for f in Path('public').rglob('index.html'))
    for path in paths:
        page.goto(base + path)
        for width in (320, 390, 768, 1280):
            page.set_viewport_size({'width': width, 'height': 900})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (path, width)
            if path in ('/', '/api-token-cost/') and width in (390, 1280):
                page.screenshot(path=f"/tmp/atlas-{width}-{path.strip('/')}.png", full_page=True)
        if axe:
            page.add_script_tag(content=Path(axe).read_text())
            issues = page.evaluate('''async () => (await axe.run(document, {
                runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
            })).violations.map(v => [v.id,v.nodes.map(n=>n.target)])''')
            if issues:
                errors.append((path, issues))
        if not page.locator('form').count():
            continue
        first = page.locator('#n0')
        output = page.locator('output')
        initial = output.inner_text()
        assert initial and 'NaN' not in initial and 'Infinity' not in initial
        first.fill('')
        assert first.get_attribute('aria-invalid') == 'true'
        assert page.locator('#copy').is_disabled()
        first.fill('2')
        assert output.inner_text() != initial
        page.locator('[type=reset]').click()
        page.wait_for_function("expected => document.querySelector('output').innerText === expected", arg=initial)
        page.set_viewport_size({'width': 320, 'height': 700})
        first.fill('999999999999999')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), path
    browser.close()
    assert not errors, errors
    print(len(paths), 'pages at 4 widths, filters, bookmark, copy, validation and reset OK. axe:', bool(axe))

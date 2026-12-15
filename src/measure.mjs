// Only offer one-page sharing on the exact production URL.
const panel = document.querySelector('#analytics');
const canonical = document.querySelector('link[rel="canonical"]');
const eligible = () => location.href === canonical?.href && !navigator.webdriver &&
  navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl;

if (panel && eligible()) {
  const button = panel.querySelector('button');
  const status = panel.querySelector('[role="status"]');
  panel.hidden = false;
  button.addEventListener('click', event => {
    if (!event.isTrusted || button.disabled || !eligible()) return;
    button.disabled = true;
    status.textContent = 'Loading analytics…';
    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.dataset.cfBeacon = JSON.stringify({ token: button.dataset.site, spa: false });
    script.onload = () => { status.textContent = 'Analytics loaded for this page only.'; };
    script.onerror = () => { status.textContent = 'Analytics unavailable.'; };
    document.body.append(script);
  });
  window.addEventListener('hashchange', () => { panel.hidden = !eligible(); });
}

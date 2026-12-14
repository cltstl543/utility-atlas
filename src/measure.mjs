// A visitor can share this view only. No tracking before consent or on previews.
const target = document.querySelector('#share-view');
if (target && location.origin === target.dataset.origin && !navigator.webdriver &&
    navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl && !location.search && !location.hash) {
  target.hidden = false;
  target.addEventListener('click', () => {
    target.disabled = true;
    target.textContent = 'Analytics enabled for this page only';
    const script = document.createElement('script');
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.dataset.cfBeacon = JSON.stringify({ token: target.dataset.site, spa: false });
    script.onerror = () => { target.textContent = 'Analytics unavailable'; };
    document.head.append(script);
  }, { once: true });
}

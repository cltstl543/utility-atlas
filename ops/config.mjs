// Only public, site-specific proof values belong here. No service credentials.
export function integrations(config) {
  const { googleVerification, bingVerification, cloudflareWebAnalytics, indexNowKey } = config;
  const hex = /^[a-f0-9]{32}$/i;
  if (!hex.test(indexNowKey) || (cloudflareWebAnalytics && !hex.test(cloudflareWebAnalytics)) ||
      (googleVerification && !/^[A-Za-z0-9_-]{8,128}$/.test(googleVerification)) ||
      (bingVerification && !hex.test(bingVerification))) throw Error('Invalid public site identifier');
  const meta = [
    ['google-site-verification', googleVerification], ['msvalidate.01', bingVerification]
  ].filter(([, value]) => value).map(([name, value]) =>
    `<meta name="${name}" content="${value}">`).join('\n');
  return { meta, beacon: cloudflareWebAnalytics, key: indexNowKey };
}

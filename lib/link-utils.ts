const AMAZON_TLDS = new Set([
  'com',
  'in',
  'co.uk',
  'de',
  'fr',
  'es',
  'it',
  'nl',
  'se',
  'pl',
  'be',
  'ca',
  'com.au',
  'co.jp',
  'com.br',
  'com.mx',
  'sg',
  'ae',
  'sa',
  'eg',
  'com.tr',
]);

export function parseSafeHttpsUrl(raw: string | null | undefined): URL | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return null;
    return url;
  } catch {
    return null;
  }
}

export function isAmazonHost(hostname: string): boolean {
  const clean = hostname.toLowerCase().replace(/^www\./, '');
  if (!clean.startsWith('amazon.')) return false;
  const tld = clean.slice('amazon.'.length);
  return AMAZON_TLDS.has(tld);
}

export function buildAmazonSearchUrl(title: string): string {
  return `https://www.amazon.in/s?k=${encodeURIComponent(title.trim())}`;
}

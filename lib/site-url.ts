const LOCAL_DEFAULT_URL = 'http://localhost:3000';

function normalize(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (trimmed.length === 0) {
    return LOCAL_DEFAULT_URL;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const scheme = process.env.NODE_ENV === 'production' ? 'https://' : 'http://';
  return `${scheme}${trimmed}`;
}

export function getSiteUrl(): string {
  const candidate = process.env.NEXT_PUBLIC_SITE_URL ?? LOCAL_DEFAULT_URL;

  try {
    return new URL(normalize(candidate)).toString().replace(/\/$/, '');
  } catch {
    return LOCAL_DEFAULT_URL;
  }
}

export function getSiteOrigin(): string {
  try {
    return new URL(getSiteUrl()).origin;
  } catch {
    return new URL(LOCAL_DEFAULT_URL).origin;
  }
}

export function toAbsoluteUrl(path: string): string {
  const base = getSiteUrl();
  return new URL(path, `${base}/`).toString();
}

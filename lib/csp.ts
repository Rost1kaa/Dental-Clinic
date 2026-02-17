type SecurityHeaderInput = {
  nonce: string;
  isDevelopment: boolean;
  formspreeEndpoint?: string;
  supabaseUrl?: string;
};

type SecurityHeaders = Record<string, string>;

function parseOrigin(value: string | undefined): string | null {
  if (!value) {
    return null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function unique(values: Array<string | null | undefined>): string[] {
  const out: string[] = [];

  for (const value of values) {
    if (!value) {
      continue;
    }

    if (!out.includes(value)) {
      out.push(value);
    }
  }

  return out;
}

function buildContentSecurityPolicy({
  nonce,
  isDevelopment,
  formspreeEndpoint,
  supabaseUrl,
}: SecurityHeaderInput): string {
  const formspreeOrigin = parseOrigin(formspreeEndpoint);
  const supabaseOrigin = parseOrigin(supabaseUrl);

  const scriptSrc = isDevelopment
    ? ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'http:', 'https:']
    : ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", 'https:', 'http:'];

  const connectSrc = unique([
    "'self'",
    formspreeOrigin,
    'https://formspree.io',
    supabaseOrigin,
    isDevelopment ? 'ws:' : null,
    isDevelopment ? 'wss:' : null,
    isDevelopment ? 'http://localhost:*' : null,
    isDevelopment ? 'http://127.0.0.1:*' : null,
  ]);

  const imgSrc = unique([
    "'self'",
    'data:',
    'blob:',
    'https://res.cloudinary.com',
  ]);

  const formAction = unique(["'self'", formspreeOrigin, 'https://formspree.io']);

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc.join(' ')}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(' ')}`,
    `form-action ${formAction.join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ];

  if (!isDevelopment) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

function randomNonce(size: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

export function createCspNonce(): string {
  try {
    return randomNonce(16);
  } catch {
    return crypto.randomUUID().replace(/-/g, '');
  }
}

export function buildSecurityHeaders(input: SecurityHeaderInput): SecurityHeaders {
  const headers: SecurityHeaders = {
    'Content-Security-Policy': buildContentSecurityPolicy(input),
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  };

  if (!input.isDevelopment) {
    headers['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains; preload';
  }

  return headers;
}

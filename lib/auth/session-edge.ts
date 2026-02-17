import {ADMIN_SESSION_COOKIE} from './constants';

type EdgeAdminSessionPayload = {
  username: string;
  issuedAt: number;
  expiresAt: number;
  nonce: string;
};

function normalizeBase64Url(value: string): string {
  const withBase64Chars = value.replace(/-/g, '+').replace(/_/g, '/');
  const mod = withBase64Chars.length % 4;

  if (mod === 0) {
    return withBase64Chars;
  }

  return `${withBase64Chars}${'='.repeat(4 - mod)}`;
}

function decodeBase64UrlJson<T>(value: string): T | null {
  try {
    return JSON.parse(atob(normalizeBase64Url(value))) as T;
  } catch {
    return null;
  }
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function safeStringEquals(left: string, right: string): boolean {
  if (left.length !== right.length) {
    return false;
  }

  let mismatch = 0;
  for (let i = 0; i < left.length; i += 1) {
    mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }

  return mismatch === 0;
}

async function signPayload(payloadBase64: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payloadBase64)
  );

  return encodeBase64Url(new Uint8Array(signature));
}

function isPayloadValid(payload: EdgeAdminSessionPayload | null): payload is EdgeAdminSessionPayload {
  if (!payload) {
    return false;
  }

  if (!payload.username || !payload.nonce) {
    return false;
  }

  if (!Number.isFinite(payload.issuedAt) || !Number.isFinite(payload.expiresAt)) {
    return false;
  }

  if (payload.expiresAt <= Date.now()) {
    return false;
  }

  return true;
}

export async function isValidAdminSessionCookieValue(
  cookieValue: string | undefined,
  expectedUsername: string,
  passwordHash: string
): Promise<boolean> {
  if (!cookieValue || !expectedUsername || !passwordHash) {
    return false;
  }

  const [payloadBase64, providedSignature] = cookieValue.split('.');
  if (!payloadBase64 || !providedSignature) {
    return false;
  }

  const expectedSignature = await signPayload(payloadBase64, passwordHash);
  if (!safeStringEquals(providedSignature, expectedSignature)) {
    return false;
  }

  const payload = decodeBase64UrlJson<EdgeAdminSessionPayload>(payloadBase64);
  if (!isPayloadValid(payload)) {
    return false;
  }

  return payload.username.toLowerCase() === expectedUsername.toLowerCase();
}

export {ADMIN_SESSION_COOKIE};

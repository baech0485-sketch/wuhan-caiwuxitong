// 会话(Session)与签名令牌(Token)工具（兼容 Middleware Edge Runtime）

export const SESSION_COOKIE_NAME = 'csch_session';
export const SESSION_VERSION = 1;
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7天

type SameSiteOption = 'lax' | 'strict' | 'none';

export interface SessionPayload {
  v: number;
  iat: number; // 毫秒时间戳
  exp: number; // 毫秒时间戳
  nonce: string;
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || '';
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function toUtf8Bytes(input: string): Uint8Array {
  return new TextEncoder().encode(input);
}

function fromUtf8Bytes(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecodeToBytes(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function constantTimeEqualString(a: string, b: string): boolean {
  return constantTimeEqualBytes(toUtf8Bytes(a), toUtf8Bytes(b));
}

async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    toUtf8Bytes(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, toUtf8Bytes(message));
  return new Uint8Array(signature);
}

function randomNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

function normalizeSameSite(input: string | undefined): SameSiteOption | null {
  const value = (input || '').trim().toLowerCase();
  if (value === 'none') return 'none';
  if (value === 'strict') return 'strict';
  if (value === 'lax') return 'lax';
  return null;
}

export function getSessionCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  const desiredSameSite = normalizeSameSite(process.env.AUTH_COOKIE_SAMESITE);

  // 说明：
  // 1. Tauri/WebView/iframe 嵌入场景通常需要 SameSite=None + Secure 才能保留登录态
  // 2. 本地开发多为 HTTP，浏览器会拒绝 SameSite=None 且不带 Secure 的 Cookie，因此开发环境回退为 lax
  const defaultSameSite: SameSiteOption = isProduction ? 'none' : 'lax';
  const sameSite: SameSiteOption =
    (desiredSameSite ?? defaultSameSite) === 'none' && !isProduction
      ? 'lax'
      : (desiredSameSite ?? defaultSameSite);

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS
  };
}

export async function createSessionToken(expiresInSeconds = SESSION_MAX_AGE_SECONDS): Promise<string> {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error('服务端未配置AUTH_SECRET，无法生成会话令牌');
  }

  const now = Date.now();
  const payload: SessionPayload = {
    v: SESSION_VERSION,
    iat: now,
    exp: now + expiresInSeconds * 1000,
    nonce: randomNonce()
  };

  const payloadB64 = base64UrlEncode(toUtf8Bytes(JSON.stringify(payload)));
  const sigBytes = await hmacSha256(secret, payloadB64);
  const sigB64 = base64UrlEncode(sigBytes);

  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(
  token: string | null | undefined
): Promise<{ ok: boolean; payload?: SessionPayload }> {
  if (!token) return { ok: false };
  const secret = getAuthSecret();
  if (!secret) return { ok: false };

  const parts = token.split('.');
  if (parts.length !== 2) return { ok: false };

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return { ok: false };

  let providedSigBytes: Uint8Array;
  try {
    providedSigBytes = base64UrlDecodeToBytes(sigB64);
  } catch {
    return { ok: false };
  }

  const expectedSigBytes = await hmacSha256(secret, payloadB64);
  if (!constantTimeEqualBytes(providedSigBytes, expectedSigBytes)) return { ok: false };

  let payload: SessionPayload;
  try {
    payload = JSON.parse(fromUtf8Bytes(base64UrlDecodeToBytes(payloadB64)));
  } catch {
    return { ok: false };
  }

  if (!payload || payload.v !== SESSION_VERSION) return { ok: false };
  if (typeof payload.exp !== 'number') return { ok: false };
  if (Date.now() > payload.exp) return { ok: false };

  return { ok: true, payload };
}

export async function getLoginDelayMs(isSuccess: boolean): Promise<number> {
  // 成功时：最小延迟用于视觉反馈；失败时：稍长延迟降低暴力尝试效率
  await sleep(0);
  return isSuccess ? 50 : 200;
}

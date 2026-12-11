import { cookies } from 'next/headers';
import crypto from 'node:crypto';

const SESSION_COOKIE_NAME = 'session';
const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;
const TOKEN_PARTS_COUNT = 3;

function signSession(payload: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET is not configured');
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const data = `${payload}.${timestamp}`;
  const hmac = crypto.createHmac('sha256', secret).update(data).digest('hex');

  const encodedPayload = Buffer.from(payload).toString('base64url');
  const encodedTimestamp = Buffer.from(timestamp).toString('base64url');

  return `${encodedPayload}.${encodedTimestamp}.${hmac}`;
}

function verifySession(token: string): string | null {
  try {
    const secret = process.env.AUTH_SECRET;
    if (!secret) {
      throw new Error('AUTH_SECRET is not configured');
    }

    const parts = token.split('.');
    if (parts.length !== TOKEN_PARTS_COUNT) return null;

    const [encodedPayload, encodedTimestamp, signature] = parts;
    const payload = Buffer.from(encodedPayload, 'base64url').toString('utf-8');
    const timestamp = Buffer.from(encodedTimestamp, 'base64url').toString('utf-8');

    const data = `${payload}.${timestamp}`;
    const expectedSignature = crypto.createHmac('sha256', secret).update(data).digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return null;
    }

    const ageSeconds = Math.floor(Date.now() / 1000) - parseInt(timestamp, 10);
    if (ageSeconds > SESSION_MAX_AGE_SECONDS) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(payload: string): string {
  const token = signSession(payload);
  const isProduction = process.env.NODE_ENV === 'production';

  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];

  if (isProduction) {
    cookieParts.push('Secure');
  }

  return cookieParts.join('; ');
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}

export function validateSession(): string | null {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession(token);
}

export function validateSessionFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get('cookie') || '';
  const cookiesList = cookieHeader.split(';').map((c) => c.trim());

  for (const cookie of cookiesList) {
    const [name, ...valueParts] = cookie.split('=');
    if (name === SESSION_COOKIE_NAME) {
      const token = valueParts.join('=');
      return verifySession(token);
    }
  }

  return null;
}

export { SESSION_COOKIE_NAME };

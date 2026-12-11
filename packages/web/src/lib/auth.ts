import { cookies } from 'next/headers';
import crypto from 'node:crypto';

const HASH_ALGORITHM = 'sha256';
const DIGEST_ENCODING_HEX: crypto.BinaryToTextEncoding = 'hex';
const DIGEST_ENCODING_BASE64URL: crypto.BinaryToTextEncoding = 'base64url';

const SESSION_COOKIE_NAME = 'session';
const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;
const TOKEN_PARTS_COUNT = 3;

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

export function verifyTelegramAuth(data: TelegramUser, botToken: string): boolean {
  try {
    const { hash, ...fields } = data;

    const secretKey = crypto.createHash(HASH_ALGORITHM).update(botToken).digest();
    const checkString = (Object.keys(fields) as (keyof typeof fields)[])
      .sort()
      .map((key) => `${key}=${fields[key]}`)
      .join('\n');

    const hmac = crypto
      .createHmac(HASH_ALGORITHM, secretKey)
      .update(checkString)
      .digest(DIGEST_ENCODING_HEX);

    return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(hash));
  } catch {
    return false;
  }
}

function signSession(payload: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET is not configured');
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const data = `${payload}.${timestamp}`;
  const hmac = crypto.createHmac(HASH_ALGORITHM, secret).update(data).digest(DIGEST_ENCODING_HEX);

  const encodedPayload = Buffer.from(payload).toString(DIGEST_ENCODING_BASE64URL);
  const encodedTimestamp = Buffer.from(timestamp).toString(DIGEST_ENCODING_BASE64URL);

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
    const payload = Buffer.from(encodedPayload, DIGEST_ENCODING_BASE64URL).toString('utf-8');
    const timestamp = Buffer.from(encodedTimestamp, DIGEST_ENCODING_BASE64URL).toString('utf-8');

    const data = `${payload}.${timestamp}`;
    const expectedSignature = crypto
      .createHmac(HASH_ALGORITHM, secret)
      .update(data)
      .digest(DIGEST_ENCODING_HEX);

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

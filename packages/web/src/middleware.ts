import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'session';
const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;

const PUBLIC_PREFIXES = ['/_next/static', '/_next/image', '/favicon.ico'] as const;

const PUBLIC_EXACT = ['/login', '/api/auth', '/api/auth/me'] as const;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  for (const prefix of PUBLIC_PREFIXES) {
    if (pathname.startsWith(prefix)) {
      return NextResponse.next();
    }
  }

  for (const exact of PUBLIC_EXACT) {
    if (pathname === exact) {
      return NextResponse.next();
    }
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token || !(await verifySessionToken(token))) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') {
      loginUrl.searchParams.set('redirect', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

async function verifySessionToken(token: string): Promise<boolean> {
  try {
    const secret = process.env.AUTH_SECRET;
    if (!secret) return false;

    const parts = token.split('.');
    if (parts.length !== 3) return false;

    const [encodedPayload, encodedTimestamp, signature] = parts;
    const payload = Buffer.from(encodedPayload, 'base64url').toString('utf-8');
    const timestamp = Buffer.from(encodedTimestamp, 'base64url').toString('utf-8');

    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );

    const data = new TextEncoder().encode(`${payload}.${timestamp}`);
    const sigBytes = hexToBytes(signature);

    const isValid = await crypto.subtle.verify('HMAC', key, sigBytes, data);
    if (!isValid) return false;
    const ageSeconds = Math.floor(Date.now() / 1000) - parseInt(timestamp, 10);
    if (ageSeconds > SESSION_MAX_AGE_SECONDS) return false;

    return true;
  } catch {
    return false;
  }
}

function hexToBytes(hex: string): ArrayBuffer {
  const length = hex.length / 2;
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return buffer;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

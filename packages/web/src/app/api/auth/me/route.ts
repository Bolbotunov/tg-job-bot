import { NextResponse } from 'next/server';
import { validateSessionFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const tgId = validateSessionFromRequest(request);

  if (!tgId) {
    return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });
  }

  return NextResponse.json({ ok: true, tgId });
}

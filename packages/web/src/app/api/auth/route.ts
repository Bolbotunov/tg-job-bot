import { NextRequest, NextResponse } from 'next/server';
import { setSessionCookie, clearSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();

    if (!password) {
      return NextResponse.json({ error: 'Пароль обязателен' }, { status: 400 });
    }

    const expectedPassword = process.env.DASHBOARD_PASSWORD;

    if (!expectedPassword) {
      console.error('DASHBOARD_PASSWORD is not configured on the server');
      return NextResponse.json(
        { error: 'Сервер не настроен (отсутствует пароль)' },
        { status: 500 },
      );
    }

    if (password !== expectedPassword) {
      return NextResponse.json({ error: 'Неверный пароль' }, { status: 401 });
    }

    const tgId = process.env.TELEGRAM_USER_ID || 'unknown';
    const sessionCookie = setSessionCookie(tgId);
    const response = NextResponse.json({ ok: true, tgId }, { status: 200 });
    response.headers.set('Set-Cookie', sessionCookie);

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.headers.set('Set-Cookie', clearSessionCookie());
  return response;
}

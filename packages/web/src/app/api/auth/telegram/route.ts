import { NextRequest, NextResponse } from 'next/server';
import { setSessionCookie, verifyTelegramAuth } from '@/lib/auth';
import type { TelegramUser } from '@/lib/auth';

const AUTH_MAX_AGE_SECONDS = 5 * 60;

export async function POST(request: NextRequest) {
  try {
    const data: TelegramUser = await request.json();

    if (!data.id || !data.hash) {
      return NextResponse.json({ error: 'Неверные данные от Telegram' }, { status: 400 });
    }

    const botToken = process.env.TELEGRAM_TOKEN;
    if (!botToken) {
      console.error('TELEGRAM_TOKEN is not configured');
      return NextResponse.json({ error: 'Сервер не настроен' }, { status: 500 });
    }

    const isValid = verifyTelegramAuth(data, botToken);
    if (!isValid) {
      return NextResponse.json({ error: 'Подпись Telegram недействительна' }, { status: 403 });
    }

    const now = Math.floor(Date.now() / 1000);
    if (now - data.auth_date > AUTH_MAX_AGE_SECONDS) {
      return NextResponse.json({ error: 'Время авторизации истекло' }, { status: 403 });
    }

    const adminTgId = process.env.TELEGRAM_USER_ID;
    if (adminTgId && String(data.id) !== adminTgId) {
      return NextResponse.json(
        {
          error: 'Доступ запрещён. Этот Telegram аккаунт не привязан к дашборду.',
          tgId: data.id,
        },
        { status: 403 },
      );
    }

    const sessionCookie = setSessionCookie(String(data.id));

    const response = NextResponse.json(
      {
        ok: true,
        tgId: data.id,
        name: data.first_name + (data.last_name ? ` ${data.last_name}` : ''),
      },
      { status: 200 },
    );
    response.headers.set('Set-Cookie', sessionCookie);

    return response;
  } catch (error) {
    console.error('Telegram auth error:', error);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}

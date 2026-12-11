'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { TelegramUser } from '@/lib/auth';

const TELEGRAM_WIDGET_URL = 'https://telegram.org/js/telegram-widget.js?22';
const WIDGET_ATTRIBUTES: Record<string, string> = {
  'data-telegram-login': '',
  'data-size': 'large',
  'data-radius': '12',
  'data-onauth': 'onTelegramAuth(user)',
  'data-request-access': 'write',
};

declare global {
  interface Window {
    onTelegramAuth: ((user: TelegramUser) => Promise<void>) | undefined;
  }
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
    if (!botUsername || containerRef.current?.childNodes.length) return;

    const script = document.createElement('script');
    script.src = TELEGRAM_WIDGET_URL;
    script.async = true;

    for (const [attr, value] of Object.entries(WIDGET_ATTRIBUTES)) {
      script.setAttribute(attr, attr === 'data-telegram-login' ? botUsername : value);
    }

    containerRef.current?.appendChild(script);

    window.onTelegramAuth = async (user: TelegramUser) => {
      setLoading(true);
      setError('');

      try {
        const res = await fetch('/api/auth/telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(user),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Ошибка авторизации');
          setLoading(false);
          return;
        }

        router.push(redirectTo);
      } catch {
        setError('Ошибка соединения с сервером');
        setLoading(false);
      }
    };

    return () => {
      window.onTelegramAuth = undefined;
    };
  }, [router, redirectTo]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white rounded-xl shadow-md py-10 px-8 max-w-sm w-full text-center">
        <div className="text-5xl mb-3">🤖</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-1">Вход в панель управления</h1>
        <p className="text-sm text-gray-400 mb-6">TG Job Bot</p>

        {error && (
          <p className="mb-4 p-2 px-3 bg-red-50 text-red-700 rounded-md text-sm text-left">
            {error}
          </p>
        )}

        <div className="flex flex-col items-center gap-4">
          {loading ? (
            <p className="text-gray-500 text-sm">Авторизация...</p>
          ) : (
            <div ref={containerRef} />
          )}
        </div>
      </div>
    </div>
  );
}

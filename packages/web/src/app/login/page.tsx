'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useState } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Ошибка входа');
        setLoading(false);
        return;
      }

      router.push(redirectTo);
    } catch {
      setError('Ошибка соединения с сервером');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white rounded-xl shadow-md py-10 px-8 max-w-sm w-full text-center">
        <div className="text-5xl mb-3">🔒</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-1">Вход в панель управления</h1>
        <p className="text-sm text-gray-400 mb-6">TG Job Bot</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-left">
          <label className="text-sm font-medium text-gray-500" htmlFor="password">
            Пароль
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Введите пароль"
            className="p-2.5 px-3.5 text-base border border-gray-300 rounded-lg outline-none transition-colors"
            autoFocus
            disabled={loading}
          />

          {error && (
            <p className="m-0 p-2 px-3 bg-red-50 text-red-700 rounded-md text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="mt-2 p-2.5 px-4 text-base font-medium bg-gray-900 text-white rounded-lg transition-opacity"
          >
            {loading ? 'Проверка...' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  );
}

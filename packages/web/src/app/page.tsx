'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function DashboardPage() {
  const router = useRouter();
  const [tgId, setTgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch('/api/auth/me');

        if (!res.ok) {
          router.push('/login');
          return;
        }

        const data = await res.json();
        setTgId(data.tgId);
      } catch {
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }

    fetchSession();
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800">TG Job Bot</h1>
        <div className="flex items-center gap-3">
          {tgId && (
            <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
              TG ID: {tgId}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Выйти
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 py-8">
        <div className="bg-white rounded-xl shadow-md p-6 max-w-2xl mx-auto">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Главная</h2>
          <p className="text-gray-600 mb-2">Добро пожаловать в панель управления TG Job Bot.</p>
          <p className="text-gray-600 mb-2">
            Здесь вы сможете создавать и управлять шаблонами поиска вакансий, которые затем можно
            использовать в Telegram-боте одной командой.
          </p>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-yellow-800 text-sm">
              🚧 Раздел с шаблонами появится здесь в следующем обновлении
            </p>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-gray-200 px-6 py-4 text-center text-sm text-gray-500">
        <p>TG Job Bot &copy; {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}

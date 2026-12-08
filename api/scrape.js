/**
 * Vercel Serverless Function — Периодический парсинг hh.ru
 * Вызывается cron-job.org раз в N часов.
 * GET /api/scrape
 */
import { fetchVacancies, normalizeVacancy } from '../src/hh-parser.js';
import { upsertVacancies, getSubscribers } from '../src/db.js';

export default async function handler(req, res) {
  try {
    console.log('Scrape started...');
    const rawVacancies = await fetchVacancies({
      text: req.query.text || 'Frontend',
      experience: req.query.experience || 'between1And3',
    });

    const normalized = rawVacancies.map(normalizeVacancy);
    let result = { total: normalized.length };

    if (process.env.SUPABASE_URL) {
      result = await upsertVacancies(normalized);
      // Отправляем уведомления подписчикам о новых вакансиях
      if (result.inserted > 0 && result.items && result.items.length > 0) {
        await notifySubscribers(result.items.slice(0, 5), result.inserted);
      }
    }

    console.log('Scrape done:', result);
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    console.error('Scrape error:', error.message);
    res.status(500).json({ ok: false, error: error.message });
  }
}

async function notifySubscribers(newItems, totalNew) {
  try {
    const subscribers = await getSubscribers();
    if (!subscribers || subscribers.length === 0) {
      console.log('No subscribers to notify');
      return;
    }

    const token = process.env.TELEGRAM_TOKEN;
    if (!token) {
      console.error('TELEGRAM_TOKEN not set, cannot send notifications');
      return;
    }

    const header = totalNew > newItems.length
      ? `\u{1F514} Найдено <b>${totalNew}</b> новых вакансий! Показываю первые ${newItems.length}:\n\n`
      : `\u{1F514} Найдено <b>${totalNew}</b> новых вакансий:\n\n`;

    const body = newItems.map((v, i) =>
      `${i + 1}. <b>${esc(v.title)}</b>\n   ${esc(v.company)} | <a href="${esc(v.url)}">перейти</a>`
    ).join('\n\n');

    const footer = '\n\nНапишите /vacancies для полного списка.';

    const text = header + body + footer;

    for (const sub of subscribers) {
      try {
        const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: sub.chat_id,
            text,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        });
        const result = await response.json();
        if (!result.ok) {
          console.error('Telegram notify error for', sub.chat_id, result.description);
        }
      } catch (e) {
        console.error('Notify error for subscriber', sub.chat_id, ':', e.message);
      }
    }

    console.log(`Notified ${subscribers.length} subscribers about ${newItems.length} new vacancies`);
  } catch (e) {
    console.error('notifySubscribers error:', e.message);
  }
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

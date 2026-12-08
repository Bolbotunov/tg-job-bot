import { fetchVacancies, normalizeVacancy } from '../src/hh-parser.js';
import { upsertVacancies, getSubscribers } from '../src/db.js';
import { CONFIG } from '../src/config.js';
import { MESSAGES } from '../src/messages.js';

export default async function handler(req, res) {
  try {
    console.log('Scrape started...');

    const rawVacancies = await fetchVacancies({
      text: req.query.text || CONFIG.SEARCH.text,
      experience: req.query.experience || CONFIG.SEARCH.experience,
    });

    const normalized = rawVacancies.map(normalizeVacancy);
    let result = { total: normalized.length };

    if (process.env.SUPABASE_URL) {
      result = await upsertVacancies(normalized);

      if (result.inserted > 0 && result.items?.length > 0) {
        const newItems = result.items.slice(0, CONFIG.VACANCIES_PER_REQUEST);
        await notifySubscribers(newItems, result.inserted);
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
    if (!subscribers?.length) {
      console.log('No subscribers to notify');
      return;
    }

    const token = process.env.TELEGRAM_TOKEN;
    if (!token) {
      console.error('TELEGRAM_TOKEN not set, cannot send notifications');
      return;
    }

    const notificationText = MESSAGES.notifySubscribers({
      items: newItems,
      total: totalNew,
    });

    for (const subscriber of subscribers) {
      try {
        const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: subscriber.chat_id,
            text: notificationText,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        });
        const telegramResult = await response.json();
        if (!telegramResult.ok) {
          console.error(
            'Telegram notify error for',
            subscriber.chat_id,
            telegramResult.description,
          );
        }
      } catch (requestError) {
        console.error('Notify error for subscriber', subscriber.chat_id, ':', requestError.message);
      }
    }

    console.log(`Notified ${subscribers.length} subscribers about ${totalNew} new vacancies`);
  } catch (error) {
    console.error('notifySubscribers error:', error.message);
  }
}

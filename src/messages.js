import { esc } from './mappers.js';
import { CONFIG } from './config.js';

const EMOJIS = {
  WAVE: '\u{1F44B}',
  MAG: '\u{1F50D}',
  BELL: '\u{1F514}',
  UNBELL: '\u{1F515}',
  CHECK: '\u{2705}',
  CROSS: '\u{274C}',
  PIN: '\u{1F4CC}',
  HOUSE: '\u{1F3E0}',
  GEAR: '\u{2699}\u{FE0F}',
  TRASH: '\u{1F5D1}\u{FE0F}',
  PAGE: '\u{1F4C4}',
};

function escTg(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─────────────────────────────
// Шаблоны поиска
// ─────────────────────────────

function describeTemplate(t) {
  const labels = CONFIG.EXPERIENCE_LABELS;
  const parts = [];
  parts.push('Поиск: ' + escTg(t.search_text));
  parts.push('опыт: ' + (t.experience ? labels[t.experience] || t.experience : 'любой'));
  parts.push('регион: ' + (t.area ? escTg(t.area) : 'любой'));
  if (t.remote) {
    parts.push('удалёнка');
  }
  return '   ' + parts.join(' | ');
}

export const MESSAGES = {
  start: ({ limit }) =>
    `\u{1F44B} <b>Привет!</b>\n\nЯ помогу найти свежие вакансии Frontend-разработчика.\n\nНажми /vacancies, чтобы получить топ-${limit} актуальных вакансий.\n\n\u{1F4C4} /templates — мои шаблоны поиска\n\u{1F514} /subscribe — подписаться на уведомления о новых вакансиях\n\u{1F515} /unsubscribe — отписаться от уведомлений`,

  help: 'Используй команды:\n/start — приветствие\n/vacancies — поиск вакансий\n/templates — шаблоны поиска\n/search <имя> — поиск по шаблону\n/subscribe — подписаться на уведомления\n/unsubscribe — отписаться от уведомлений',

  searchInProgress: '\u{1F50D} Ищу вакансии на hh.ru...',

  vacanciesNotFound: '\u274C Вакансий не найдено.',

  vacancyHeader: (index) => `<b>\u{1F4CC} Вакансия #${index}</b>\n`,

  summary: ({ shown, total }) =>
    `\u2705 <b>Готово!</b> Показано <b>${shown}</b> из <b>${total}</b> найденных вакансий.`,

  subscribeSuccess:
    '\u2705 Вы подписались на уведомления о новых вакансиях!\n\nТеперь, когда я найду новые вакансии на hh.ru, я сам пришлю вам оповещение.',

  unsubscribeSuccess:
    '\u{1F515} Вы отписались от уведомлений. Чтобы снова получать оповещения — напишите /subscribe.',

  subscribeError: (message) => `\u274C Ошибка при подписке: ${esc(message)}`,

  unsubscribeError: (message) => `\u274C Ошибка при отписке: ${esc(message)}`,

  genericError: (message) => `\u274C <b>Ошибка</b>\n${esc(message)}`,

  // ─────────────────────────────
  // Шаблоны поиска
  // ─────────────────────────────

  templatesList: ({ templates }) => {
    if (!templates.length) {
      return EMOJIS.PAGE + ' Нет шаблонов.';
    }
    return (
      EMOJIS.PAGE +
      ' <b>Ваши шаблоны поиска:</b>\n\n' +
      templates
        .map((t, i) => i + 1 + '. <b>' + escTg(t.name) + '</b>\n' + describeTemplate(t))
        .join('\n') +
      '\n\n/search <b>название</b> — использовать'
    );
  },

  templateNotFound: (name) => EMOJIS.CROSS + ' Шаблон <b>' + escTg(name) + '</b> не найден.',

  templateSearched: (name) => EMOJIS.MAG + ' Ищу по шаблону <b>' + escTg(name) + '</b>...',

  templateAdded: (name) => EMOJIS.CHECK + ' Шаблон <b>' + escTg(name) + '</b> сохранён.',

  templateDeleted: (name) => EMOJIS.TRASH + ' Шаблон <b>' + escTg(name) + '</b> удалён.',

  notifySubscribers: ({ items, total }) => {
    const header =
      total > items.length
        ? `\u{1F514} Найдено <b>${total}</b> новых вакансий! Показываю первые ${items.length}:\n\n`
        : `\u{1F514} Найдено <b>${total}</b> новых вакансий:\n\n`;

    const body = items
      .map(
        (vacancy, index) =>
          `${index + 1}. <b>${esc(vacancy.title)}</b>\n   ${esc(vacancy.company)} | <a href="${esc(vacancy.url)}">перейти</a>`,
      )
      .join('\n\n');

    const footer = '\n\nНапишите /vacancies для полного списка.';
    return header + body + footer;
  },
};

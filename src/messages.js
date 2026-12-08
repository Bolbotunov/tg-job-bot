export const MESSAGES = {
  start: ({ limit }) =>
    `\u{1F44B} <b>Привет!</b>\n\nЯ помогу найти свежие вакансии Frontend-разработчика.\n\nНажми /vacancies, чтобы получить топ-${limit} актуальных вакансий.\n\n\u{1F514} /subscribe — подписаться на уведомления о новых вакансиях\n\u{1F515} /unsubscribe — отписаться от уведомлений`,

  help: 'Используй команды:\n/start — приветствие\n/vacancies — поиск вакансий\n/subscribe — подписаться на уведомления\n/unsubscribe — отписаться от уведомлений',

  searchInProgress: '\u{1F50D} Ищу вакансии на hh.ru...',

  vacanciesNotFound: '\u274C Вакансий не найдено.',

  vacancyHeader: (index) => `<b>\u{1F4CC} Вакансия #${index}</b>\n`,

  summary: ({ shown, total }) =>
    `\u2705 <b>Готово!</b> Показано <b>${shown}</b> из <b>${total}</b> найденных вакансий.`,

  subscribeSuccess:
    '\u2705 Вы подписались на уведомления о новых вакансиях!\n\nТеперь, когда я найду новые вакансии на hh.ru, я сам пришлю вам оповещение.',

  unsubscribeSuccess:
    '\u{1F515} Вы отписались от уведомлений. Чтобы снова получать оповещения — напишите /subscribe.',

  subscribeError: (message) => `\u274C Ошибка при подписке: ${_escapeHtml(message)}`,

  unsubscribeError: (message) => `\u274C Ошибка при отписке: ${_escapeHtml(message)}`,

  genericError: (message) => `\u274C <b>Ошибка</b>\n${_escapeHtml(message)}`,

  /** Сообщение для /api/scrape, когда найдены новые вакансии */
  notifySubscribers: ({ items, total }) => {
    const header =
      total > items.length
        ? `\u{1F514} Найдено <b>${total}</b> новых вакансий! Показываю первые ${items.length}:\n\n`
        : `\u{1F514} Найдено <b>${total}</b> новых вакансий:\n\n`;

    const body = items
      .map(
        (vacancy, index) =>
          `${index + 1}. <b>${_escapeHtml(vacancy.title)}</b>\n   ${_escapeHtml(vacancy.company)} | <a href="${_escapeHtml(vacancy.url)}">перейти</a>`,
      )
      .join('\n\n');

    const footer = '\n\nНапишите /vacancies для полного списка.';
    return header + body + footer;
  },
};

function _escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

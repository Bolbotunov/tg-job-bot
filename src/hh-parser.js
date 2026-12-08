import { CONFIG } from './config.js';

function decodeHtmlEntities(str) {
  return str
    .replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractInitialStateJSON(html) {
  const templateRegex = /<template\s+[^>]*id\s*=\s*"HH-Lux-InitialState"[^>]*>/i;
  const match = html.match(templateRegex);
  if (!match) {
    throw new Error('Не найден тег <template id="HH-Lux-InitialState">');
  }

  const startIdx = match.index + match[0].length;
  const endIdx = html.indexOf('</template>', startIdx);
  if (endIdx <= startIdx) {
    throw new Error('Не найден закрывающий тег </template>');
  }

  const rawJson = html.substring(startIdx, endIdx).trim();
  if (!rawJson) {
    throw new Error('Текст внутри <template> пуст');
  }

  return JSON.parse(decodeHtmlEntities(rawJson));
}

/**

 * @param {object} options - параметры поиска
 * @param {string} options.text - поисковый запрос
 * @param {string} options.experience - опыт ('between1And3' и т.д.)
 * @param {string} [options.area] - регион (например, 1002 для Минска)
 * @param {string} [options.remote] - удалённая работа (1 или 0)
 */
export async function fetchVacancies(options = {}) {
  const params = {
    text: options.text || CONFIG.SEARCH.text,
    experience: options.experience || CONFIG.SEARCH.experience,
  };
  if (options.area) {
    params.area = options.area;
  }
  if (options.remote !== undefined) {
    params.remote = options.remote ? '1' : '0';
  }

  const url = CONFIG.HH_SEARCH_URL + '?' + new URLSearchParams(params).toString();

  const response = await fetch(url, {
    headers: {
      'User-Agent': CONFIG.CHROME_UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  });

  if (!response.ok) {
    throw new Error('Ошибка HTTP ' + response.status + ' при запросе к ' + url);
  }

  const html = await response.text();
  const data = extractInitialStateJSON(html);
  const result = data.vacancySearchResult;

  if (!result) {
    throw new Error('Отсутствует поле vacancySearchResult');
  }
  if (!Array.isArray(result.vacancies)) {
    throw new Error('vacancies — не массив');
  }

  return result.vacancies;
}

export function normalizeVacancy(rawVacancy) {
  const compensation = rawVacancy.compensation || {};
  const salaryFrom = compensation.from !== null ? Number(compensation.from) : null;
  const salaryTo = compensation.to !== null ? Number(compensation.to) : null;

  return {
    hh_id: String(rawVacancy.vacancyId),
    title: rawVacancy.name || '',
    company: rawVacancy.company?.name || '',
    salary_from: salaryFrom,
    salary_to: salaryTo,
    currency: compensation.currencyCode || null,
    gross: compensation.gross || false,
    location: rawVacancy.area?.name || '',
    experience: rawVacancy.workExperience || null,
    remote:
      rawVacancy.workScheduleByDays === 'REMOTE' ||
      rawVacancy.workFormats?.includes('REMOTE') ||
      false,
    url: rawVacancy.links?.desktop || `https://hh.ru/vacancy/${rawVacancy.vacancyId}`,
    raw_data: rawVacancy,
  };
}

export function formatVacancyToHTML(vacancy) {
  const salary = formatSalaryText(vacancy);
  let text = '';
  text += '<b>Название:</b> ' + esc(vacancy.title) + '\n';
  text += '<b>Компания:</b> ' + esc(vacancy.company) + '\n';
  text += '<b>Зарплата:</b> ' + esc(salary) + '\n';

  if (vacancy.location) {
    text += '<b>Локация:</b> ' + esc(vacancy.location) + '\n';
  }
  if (vacancy.remote) {
    text += '🏠 <b>Удалёнка</b>\n';
  }

  text += '<b>Ссылка:</b> <a href="' + esc(vacancy.url) + '">перейти</a>';
  return text;
}

function formatSalaryText(vacancy) {
  if (vacancy.salary_from === null && vacancy.salary_to === null) {
    return 'не указана';
  }

  const parts = [];

  if (vacancy.salary_from !== null) {
    parts.push('от ' + vacancy.salary_from);
  }
  if (vacancy.salary_to !== null) {
    parts.push('до ' + vacancy.salary_to);
  }

  const range = parts.join(' ');
  const currency = vacancy.currency || '';
  const gross = vacancy.gross ? ' (до вычета налогов)' : ' (на руки)';
  return range + ' ' + currency + gross;
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

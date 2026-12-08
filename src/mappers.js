export function vacancyToDbRow(vacancy) {
  return {
    hh_id: vacancy.hh_id,
    title: vacancy.title,
    company: vacancy.company,
    salary_from: vacancy.salary_from,
    salary_to: vacancy.salary_to,
    currency: vacancy.currency,
    gross: vacancy.gross,
    location: vacancy.location,
    experience: vacancy.experience,
    remote: vacancy.remote,
    url: vacancy.url,
    last_seen_at: new Date().toISOString(),
  };
}

export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatSalaryText(vacancy) {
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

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

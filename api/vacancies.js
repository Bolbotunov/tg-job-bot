import { getVacancies } from '../src/db.js';

const QUERY_TO_FILTER = [
  { query: 'location', filter: 'location', transform: (value) => value },
  { query: 'experience', filter: 'experience', transform: (value) => value },
  { query: 'remote', filter: 'remote', transform: (value) => value === 'true' },
  { query: 'since', filter: 'since', transform: (value) => value },
  {
    query: 'limit',
    filter: 'limit',
    transform: (value) => parseInt(value, 10),
  },
];

export default async function handler(req, res) {
  try {
    const filters = {};

    for (const mapping of QUERY_TO_FILTER) {
      const rawValue = req.query[mapping.query];
      if (rawValue !== undefined) {
        filters[mapping.filter] = mapping.transform(rawValue);
      }
    }

    const vacancies = await getVacancies(filters);
    res.status(200).json({ ok: true, total: vacancies.length, items: vacancies });
  } catch (error) {
    console.error('API error:', error.message);
    res.status(500).json({ ok: false, error: error.message });
  }
}

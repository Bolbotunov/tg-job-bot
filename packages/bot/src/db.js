import { createClient } from '@supabase/supabase-js';
import { vacancyToDbRow } from './mappers.js';
import { hoursAgoToISO } from './date.js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY must be set');
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function query(promise, errorPrefix) {
  const { data, error } = await promise;
  if (error) {
    throw new Error(`${errorPrefix}: ${error.message}`);
  }
  return data;
}

export async function upsertVacancies(vacancies) {
  if (!vacancies.length) {
    return { inserted: 0, updated: 0, items: [] };
  }

  const rows = vacancies.map(vacancyToDbRow);

  const existingIds = rows.map((row) => row.hh_id);
  const { data: existingRecords } = await supabase
    .from('vacancies')
    .select('hh_id')
    .in('hh_id', existingIds);

  const existingSet = new Set((existingRecords || []).map((record) => record.hh_id));

  const toInsert = rows.filter((row) => !existingSet.has(row.hh_id));
  const toUpdate = rows.filter((row) => existingSet.has(row.hh_id));

  if (toInsert.length) {
    const newRows = toInsert.map((row) => ({
      ...row,
      first_seen_at: row.last_seen_at,
    }));
    const { error: insertError } = await supabase.from('vacancies').insert(newRows);
    if (insertError) {
      throw new Error('Insert: ' + insertError.message);
    }
  }

  for (const row of toUpdate) {
    const { error: updateError } = await supabase
      .from('vacancies')
      .update({ last_seen_at: row.last_seen_at, is_active: true })
      .eq('hh_id', row.hh_id);
    if (updateError) {
      throw new Error('Update: ' + updateError.message);
    }
  }

  return {
    inserted: toInsert.length,
    updated: toUpdate.length,
    items: toInsert,
  };
}

export async function getSubscribers() {
  return (await query(supabase.from('subscriptions').select('*'), 'Subscribers')) || [];
}

export async function addSubscriber(telegramId, chatId) {
  return query(
    supabase
      .from('subscriptions')
      .upsert({ telegram_id: telegramId, chat_id: chatId }, { onConflict: 'telegram_id' }),
    'AddSub',
  );
}

export async function removeSubscriber(telegramId) {
  return query(supabase.from('subscriptions').delete().eq('telegram_id', telegramId), 'RemoveSub');
}

export async function isSubscribed(telegramId) {
  const data = await query(
    supabase
      .from('subscriptions')
      .select('telegram_id')
      .eq('telegram_id', telegramId)
      .maybeSingle(),
    'SubCheck',
  );
  return !!data;
}

export async function getVacancies(filters = {}) {
  const { location, experience, remote, since, limit } = filters;

  const conditions = [
    ['is_active', 'eq', true],
    ['location', 'ilike', location && `%${location}%`],
    ['experience', 'eq', experience],
    ['remote', 'eq', remote],
    ['first_seen_at', 'gte', since],
  ].filter(([, , value]) => value !== undefined);

  let queryBuilder = supabase
    .from('vacancies')
    .select('*')
    .order('last_seen_at', { ascending: false });
  for (const [field, op, value] of conditions) {
    if (value !== null) {
      queryBuilder = queryBuilder[op](field, value);
    }
  }
  if (limit) {
    queryBuilder = queryBuilder.limit(limit);
  }

  return (await query(queryBuilder, 'Query')) || [];
}

export async function addTemplate(template) {
  return query(
    supabase
      .from('search_templates')
      .insert({
        name: template.name,
        search_text: template.search_text,
        experience: template.experience || null,
        remote: template.remote,
        area: template.area || null,
        tg_id: template.tg_id || null,
      })
      .select()
      .single(),
    'AddTemplate',
  );
}

export async function getTemplates(tgId) {
  let queryBuilder = supabase
    .from('search_templates')
    .select('*')
    .order('created_at', { ascending: false });

  if (tgId) {
    queryBuilder = queryBuilder.eq('tg_id', tgId);
  }

  return (await query(queryBuilder, 'Templates')) || [];
}

export async function getTemplateByName(name) {
  return query(
    supabase.from('search_templates').select('*').eq('name', name).maybeSingle(),
    'Template',
  );
}

export async function deleteTemplate(name) {
  return query(supabase.from('search_templates').delete().eq('name', name), 'DelTemplate');
}

export async function getNewVacanciesCount(hours = 24) {
  const since = hoursAgoToISO(hours);
  const { count, error } = await supabase
    .from('vacancies')
    .select('*', { count: 'exact', head: true })
    .gte('first_seen_at', since);
  if (error) {
    throw new Error(error.message);
  }
  return count || 0;
}

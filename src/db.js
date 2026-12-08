import { createClient } from '@supabase/supabase-js';
import { vacancyToDbRow } from './mappers.js';

let supabaseInstance = null;

function getSupabase() {
  if (supabaseInstance) {
    return supabaseInstance;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be set');
  }

  supabaseInstance = createClient(supabaseUrl, supabaseKey);
  return supabaseInstance;
}

export async function upsertVacancies(vacancies) {
  if (!vacancies.length) {
    return { inserted: 0, updated: 0, items: [] };
  }

  const supabase = getSupabase();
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
  const supabase = getSupabase();
  const { data, error } = await supabase.from('subscriptions').select('*');
  if (error) {
    throw new Error('Subscribers: ' + error.message);
  }
  return data || [];
}

export async function addSubscriber(telegramId, chatId) {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('subscriptions')
    .upsert({ telegram_id: telegramId, chat_id: chatId }, { onConflict: 'telegram_id' });
  if (error) {
    throw new Error('AddSub: ' + error.message);
  }
}

export async function removeSubscriber(telegramId) {
  const supabase = getSupabase();
  const { error } = await supabase.from('subscriptions').delete().eq('telegram_id', telegramId);
  if (error) {
    throw new Error('RemoveSub: ' + error.message);
  }
}

export async function getVacancies(filters = {}) {
  const supabase = getSupabase();
  let queryBuilder = supabase
    .from('vacancies')
    .select('*')
    .eq('is_active', true)
    .order('last_seen_at', { ascending: false });

  if (filters.location) {
    queryBuilder = queryBuilder.ilike('location', '%' + filters.location + '%');
  }
  if (filters.experience) {
    queryBuilder = queryBuilder.eq('experience', filters.experience);
  }
  if (filters.remote !== undefined) {
    queryBuilder = queryBuilder.eq('remote', filters.remote);
  }
  if (filters.since) {
    queryBuilder = queryBuilder.gte('first_seen_at', filters.since);
  }
  if (filters.limit) {
    queryBuilder = queryBuilder.limit(filters.limit);
  }

  const { data, error } = await queryBuilder;
  if (error) {
    throw new Error('Query: ' + error.message);
  }
  return data || [];
}

export async function addTemplate(template) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('search_templates')
    .insert({
      name: template.name,
      search_text: template.search_text,
      experience: template.experience || null,
      remote: template.remote,
      area: template.area || null,
    })
    .select()
    .single();

  if (error) {
    throw new Error('AddTemplate: ' + error.message);
  }
  return data;
}

export async function getTemplates() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('search_templates')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Templates: ' + error.message);
  }
  return data || [];
}

export async function getTemplateByName(name) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('search_templates')
    .select('*')
    .eq('name', name)
    .maybeSingle();

  if (error) {
    throw new Error('Template: ' + error.message);
  }
  return data;
}

export async function deleteTemplate(name) {
  const supabase = getSupabase();
  const { error } = await supabase.from('search_templates').delete().eq('name', name);

  if (error) {
    throw new Error('DelTemplate: ' + error.message);
  }
}

export async function getNewVacanciesCount(hours = 24) {
  const supabase = getSupabase();
  const since = new Date(Date.now() - hours * 3600 * 1000).toISOString();
  const { count, error } = await supabase
    .from('vacancies')
    .select('*', { count: 'exact', head: true })
    .gte('first_seen_at', since);
  if (error) {
    throw new Error(error.message);
  }
  return count || 0;
}

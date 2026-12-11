CREATE TABLE IF NOT EXISTS vacancies (
  id BIGSERIAL PRIMARY KEY,
  hh_id TEXT UNIQUE NOT NULL,              -- ID вакансии на hh.ru
  title TEXT NOT NULL,                      -- Название
  company TEXT NOT NULL DEFAULT '',         -- Компания
  salary_from NUMERIC,                      -- Зарплата от
  salary_to NUMERIC,                        -- Зарплата до
  currency TEXT,                            -- Валюта (RUR, USD, BYN, EUR)
  gross BOOLEAN DEFAULT FALSE,              -- До вычета налогов
  location TEXT DEFAULT '',                 -- Город / регион
  experience TEXT,                          -- Опыт (between1And3, noExperience, etc.)
  remote BOOLEAN DEFAULT FALSE,             -- Удалёнка
  url TEXT NOT NULL,                        -- Ссылка на вакансию
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),  -- Когда впервые появилась
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),   -- Когда последний раз видели
  is_active BOOLEAN DEFAULT TRUE            -- Активна (если пропала — FALSE)
);

CREATE INDEX IF NOT EXISTS idx_vacancies_location ON vacancies (location);
CREATE INDEX IF NOT EXISTS idx_vacancies_experience ON vacancies (experience);
CREATE INDEX IF NOT EXISTS idx_vacancies_remote ON vacancies (remote);
CREATE INDEX IF NOT EXISTS idx_vacancies_first_seen ON vacancies (first_seen_at);
CREATE INDEX IF NOT EXISTS idx_vacancies_hh_id ON vacancies (hh_id);

CREATE TABLE IF NOT EXISTS subscriptions (
  telegram_id BIGINT PRIMARY KEY,
  chat_id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS search_templates (
  id BIGSERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  search_text TEXT NOT NULL,
  experience TEXT,
  remote BOOLEAN,
  area TEXT,
  tg_id BIGINT,                            -- Telegram ID владельца шаблона (для веб-интерфейса)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_search_templates_tg_id ON search_templates (tg_id);
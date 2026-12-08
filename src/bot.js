import { fetchVacancies, normalizeVacancy, formatVacancyToHTML } from './hh-parser.js';
import {
  upsertVacancies,
  addSubscriber,
  removeSubscriber,
  isSubscribed,
  getTemplates,
  getTemplateByName,
} from './db.js';
import { CONFIG } from './config.js';
import { MESSAGES } from './messages.js';

export function registerCommands(bot) {
  bot.start(async (ctx) => {
    const subscribed = await isSubscribed(ctx.from.id);
    return ctx.reply(
      MESSAGES.start({ limit: CONFIG.VACANCIES_PER_REQUEST, isSubscribed: subscribed }),
      {
        parse_mode: 'HTML',
      },
    );
  });

  bot.command('subscribe', async (ctx) => {
    try {
      await addSubscriber(ctx.from.id, ctx.chat.id);
      return ctx.reply(MESSAGES.subscribeSuccess, { parse_mode: 'HTML' });
    } catch (error) {
      return ctx.reply(MESSAGES.subscribeError(error.message), {
        parse_mode: 'HTML',
      });
    }
  });

  bot.command('unsubscribe', async (ctx) => {
    try {
      await removeSubscriber(ctx.from.id);
      return ctx.reply(MESSAGES.unsubscribeSuccess, { parse_mode: 'HTML' });
    } catch (error) {
      return ctx.reply(MESSAGES.unsubscribeError(error.message), {
        parse_mode: 'HTML',
      });
    }
  });

  bot.command('templates', async (ctx) => {
    try {
      const templates = await getTemplates();
      return ctx.reply(MESSAGES.templatesList({ templates }), {
        parse_mode: 'HTML',
      });
    } catch (error) {
      console.error('Templates error:', error.message);
      return ctx.reply(MESSAGES.genericError(error.message), {
        parse_mode: 'HTML',
      });
    }
  });

  bot.command('search', async (ctx) => {
    try {
      const name = ctx.message.text.replace(/^\/search\s+/i, '').trim();
      if (!name) {
        return ctx.reply(MESSAGES.help, { parse_mode: 'HTML' });
      }

      const template = await getTemplateByName(name);
      if (!template) {
        return ctx.reply(MESSAGES.templateNotFound(name), { parse_mode: 'HTML' });
      }

      const statusMsg = await ctx.reply(MESSAGES.templateSearched(name));

      const rawVacancies = await fetchVacancies({
        text: template.search_text,
        experience: template.experience || undefined,
        area: template.area || undefined,
        remote: template.remote,
      });
      const vacancies = rawVacancies.map(normalizeVacancy);

      try {
        await ctx.telegram.deleteMessage(ctx.chat.id, statusMsg.message_id);
      } catch {}

      if (vacancies.length === 0) {
        return ctx.reply(MESSAGES.vacanciesNotFound, { parse_mode: 'HTML' });
      }

      const top = vacancies.slice(0, CONFIG.VACANCIES_PER_REQUEST);
      let sent = 0;
      for (const v of top) {
        sent++;
        await ctx.reply(MESSAGES.vacancyHeader(sent) + formatVacancyToHTML(v), {
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        });
      }

      await ctx.reply(MESSAGES.summary({ shown: sent, total: vacancies.length }), {
        parse_mode: 'HTML',
      });

      if (process.env.SUPABASE_URL) {
        try {
          console.log('DB:', await upsertVacancies(vacancies));
        } catch (dbErr) {
          console.error('DB err:', dbErr.message);
        }
      }
    } catch (error) {
      console.error('Search error:', error.message);
      await ctx.reply(MESSAGES.genericError(error.message), {
        parse_mode: 'HTML',
      });
    }
  });

  bot.command('vacancies', async (ctx) => {
    try {
      const statusMessage = await ctx.reply(MESSAGES.searchInProgress);

      const rawVacancies = await fetchVacancies();
      const vacancies = rawVacancies.map(normalizeVacancy);

      try {
        await ctx.telegram.deleteMessage(ctx.chat.id, statusMessage.message_id);
      } catch {}

      if (vacancies.length === 0) {
        return ctx.reply(MESSAGES.vacanciesNotFound, {
          parse_mode: 'HTML',
        });
      }

      const topVacancies = vacancies.slice(0, CONFIG.VACANCIES_PER_REQUEST);
      let sentCount = 0;

      for (const vacancy of topVacancies) {
        sentCount++;
        await ctx.reply(MESSAGES.vacancyHeader(sentCount) + formatVacancyToHTML(vacancy), {
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        });
      }

      await ctx.reply(MESSAGES.summary({ shown: sentCount, total: vacancies.length }), {
        parse_mode: 'HTML',
      });

      if (process.env.SUPABASE_URL) {
        try {
          console.log('DB:', await upsertVacancies(vacancies));
        } catch (dbError) {
          console.error('DB err:', dbError.message);
        }
      }
    } catch (error) {
      console.error('Error:', error.message);
      await ctx.reply(MESSAGES.genericError(error.message), {
        parse_mode: 'HTML',
      });
    }
  });

  bot.on('text', (ctx) => {
    return ctx.reply(MESSAGES.help);
  });
}

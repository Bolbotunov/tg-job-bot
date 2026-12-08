/**
 * Bot logic — commands /start and /vacancies
 */
import { fetchVacancies, normalizeVacancy, formatVacancyToHTML } from "./hh-parser.js";
import { upsertVacancies, addSubscriber, removeSubscriber } from "./db.js";

const N = 5;

export function registerCommands(bot, Telegraf) {
  bot.start((ctx) => {
    return ctx.reply(
      "\u{1F44B} <b>Привет!</b>\n\nЯ помогу найти свежие вакансии Frontend-разработчика.\n\nНажми /vacancies, чтобы получить топ-" + N + " актуальных вакансий.\n\n\u{1F514} /subscribe — подписаться на уведомления о новых вакансиях\n\u{1F515} /unsubscribe — отписаться от уведомлений",
      { parse_mode: "HTML" }
    );
  });

  bot.command("subscribe", async (ctx) => {
    try {
      await addSubscriber(ctx.from.id, ctx.chat.id);
      return ctx.reply("\u2705 Вы подписались на уведомления о новых вакансиях!\n\nТеперь, когда я найду новые вакансии на hh.ru, я сам пришлю вам оповещение.", { parse_mode: "HTML" });
    } catch (error) {
      return ctx.reply("\u274C Ошибка при подписке: " + String(error.message).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"), { parse_mode: "HTML" });
    }
  });

  bot.command("unsubscribe", async (ctx) => {
    try {
      await removeSubscriber(ctx.from.id);
      return ctx.reply("\u{1F515} Вы отписались от уведомлений. Чтобы снова получать оповещения — напишите /subscribe.", { parse_mode: "HTML" });
    } catch (error) {
      return ctx.reply("\u274C Ошибка при отписке: " + String(error.message).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"), { parse_mode: "HTML" });
    }
  });

  bot.command("vacancies", async (ctx) => {
    try {
      const s = await ctx.reply("\u{1F50D} Ищу вакансии на hh.ru...");
      const raw = await fetchVacancies();
      const vacs = raw.map(normalizeVacancy);
      try { await ctx.telegram.deleteMessage(ctx.chat.id, s.message_id); } catch {}
      if (vacs.length === 0) return ctx.reply("\u274C Вакансий не найдено.", { parse_mode: "HTML" });
      const top = vacs.slice(0, N);
      let i = 0;
      for (const v of top) {
        await ctx.reply("<b>\u{1F4CC} Вакансия #" + (++i) + "</b>\n" + formatVacancyToHTML(v), {
          parse_mode: "HTML", disable_web_page_preview: true,
        });
      }
      await ctx.reply("\u2705 <b>Готово!</b> Показано <b>" + i + "</b> из <b>" + vacs.length + "</b> найденных вакансий.", { parse_mode: "HTML" });
      if (process.env.SUPABASE_URL) {
        try { console.log("DB:", await upsertVacancies(vacs)); } catch(e) { console.error("DB err:", e.message); }
      }
    } catch (error) {
      console.error("Error:", error.message);
      const m = String(error.message).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      await ctx.reply("\u274C <b>Ошибка</b>\n" + m, { parse_mode: "HTML" });
    }
  });

  bot.on("text", (ctx) => {
    return ctx.reply("Используй команды:\n/start — приветствие\n/vacancies — поиск вакансий\n/subscribe — подписаться на уведомления\n/unsubscribe — отписаться от уведомлений");
  });
}
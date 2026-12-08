import process from 'node:process';
import 'dotenv/config';
import { Telegraf } from 'telegraf';
import { registerCommands } from './src/bot.js';

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;

if (!TELEGRAM_TOKEN) {
  console.error('❌ Ошибка: не указан TELEGRAM_TOKEN в .env');
  process.exit(1);
}

const bot = new Telegraf(TELEGRAM_TOKEN);
registerCommands(bot);

bot.launch().then(() => {
  console.log('✅ TG Job Bot запущен (local polling). Нажмите Ctrl+C для остановки.');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

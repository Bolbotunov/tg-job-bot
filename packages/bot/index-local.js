import process from 'node:process';
import 'dotenv/config';
import { Telegraf } from 'telegraf';
import { registerCommands } from './src/bot.js';

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;

if (!TELEGRAM_TOKEN) {
  console.error('ERROR: TELEGRAM_TOKEN not set in .env');
  process.exit(1);
}

const bot = new Telegraf(TELEGRAM_TOKEN);
registerCommands(bot);

bot.launch().then(() => {
  console.log('TG Job Bot started (local polling). Press Ctrl+C to stop.');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

import { Bot, InlineKeyboard } from 'grammy';
import { env } from './env.js';
import { ensureUser } from './game/service.js';
import { parseRef } from './auth.js';

export const bot = new Bot(env.BOT_TOKEN);

export const inviteLink = (userId: number) =>
  `https://t.me/${env.BOT_USERNAME}/${env.MINIAPP_NAME}?startapp=ref_${userId}`;

const openKb = () => new InlineKeyboard().webApp('☢️ Открыть убежище', env.WEBAPP_URL);

bot.command('start', async (ctx) => {
  if (!ctx.from) return;
  await ensureUser(ctx.from, parseRef(ctx.match));
  await ctx.reply(
    'Добро пожаловать, Смотритель.\n\nУбежище ждёт: расселяй жителей, строй отсеки, торгуй. ' +
      'Каждый друг, пришедший по твоей ссылке, — новое место в убежище.',
    { reply_markup: openKb() },
  );
});

bot.command('invite', async (ctx) => {
  if (!ctx.from) return;
  await ctx.reply(`Твоя ссылка для вербовки:\n${inviteLink(ctx.from.id)}`);
});

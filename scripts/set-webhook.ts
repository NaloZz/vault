// npm run webhook -- https://your-domain.com
import { bot } from '../src/bot';
import { env } from '../src/env';

const base = process.argv[2];
if (!base) throw new Error('usage: npm run webhook -- https://your-domain.com');

bot.api
  .setWebhook(`${base.replace(/\/$/, '')}/webhook`, { secret_token: env.WEBHOOK_SECRET })
  .then(() => console.log('webhook set'));

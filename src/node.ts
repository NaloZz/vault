import { serve } from '@hono/node-server';
import app from './index';
import { bot } from './bot';
import { env } from './env';

serve({ fetch: app.fetch, port: env.PORT }, (i) => console.log(`api on :${i.port}`));

if (env.BOT_MODE === 'polling') {
  bot.api.deleteWebhook().then(() => bot.start({ onStart: (me) => console.log(`polling as @${me.username}`) }));
}

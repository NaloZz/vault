import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { webhookCallback } from 'grammy';
import { z } from 'zod';
import { env } from './env.js';
import { bot, inviteLink } from './bot.js';
import { validateInitData, parseRef, type TgUser } from './auth.js';
import {
  ensureUser, readView, buildRoom, upgradeRoom, assignDweller, recruitDweller, GameError,
} from './game/service.js';

type Vars = { Variables: { tg: TgUser; startParam?: string } };

export function createApp() {
  const app = new Hono();

  app.get('/health', (c) => c.json({ ok: true }));
  app.post('/webhook', webhookCallback(bot, 'hono', { secretToken: env.WEBHOOK_SECRET }));

  const api = new Hono<Vars>();
  api.use('*', cors({ origin: new URL(env.WEBAPP_URL).origin }));

  api.use('*', async (c, next) => {
    if (c.req.method === 'OPTIONS') return next();
    const h = c.req.header('Authorization') ?? '';
    if (h.startsWith('tma ')) {
      const data = validateInitData(h.slice(4), env.BOT_TOKEN);
      if (!data) return c.json({ error: 'unauthorized' }, 401);
      c.set('tg', data.user);
      c.set('startParam', data.startParam);
      return next();
    }
    if (env.DEV_AUTH === 'true' && h.startsWith('dev ')) {
      const id = Number(h.slice(4));
      if (!Number.isSafeInteger(id)) return c.json({ error: 'unauthorized' }, 401);
      c.set('tg', { id, first_name: `dev${id}` });
      return next();
    }
    return c.json({ error: 'unauthorized' }, 401);
  });

  // Вход в игру: создаёт игрока (с рефералом из start_param) и отдаёт состояние
  api.get('/me', async (c) => {
    const tg = c.get('tg');
    await ensureUser(tg, parseRef(c.get('startParam')));
    return c.json({ ...(await readView(tg.id)), inviteLink: inviteLink(tg.id) });
  });

  const notifyReferrer = async (referrerId: number | null) => {
    if (!referrerId) return;
    // await, а не fire-and-forget: на serverless процесс могут заморозить сразу после ответа
    await bot.api
      .sendMessage(referrerId, '🎉 Твой друг заселился в мир! В убежище появилось новое место и новый житель.')
      .catch(() => {});
  };
  const respond = async (c: any, p: Promise<{ view: unknown; rewardedReferrer: number | null }>) => {
    const { view, rewardedReferrer } = await p;
    await notifyReferrer(rewardedReferrer);
    return c.json(view);
  };

  api.post('/rooms', async (c) => {
    const { type } = z.object({ type: z.string() }).parse(await c.req.json());
    return respond(c, buildRoom(c.get('tg').id, type));
  });
  api.post('/rooms/:id/upgrade', (c) =>
    respond(c, upgradeRoom(c.get('tg').id, z.coerce.number().int().parse(c.req.param('id')))));
  api.post('/dwellers/recruit', (c) => respond(c, recruitDweller(c.get('tg').id)));
  api.post('/dwellers/:id/assign', async (c) => {
    const { roomId } = z.object({ roomId: z.number().int().nullable() }).parse(await c.req.json());
    return respond(c, assignDweller(c.get('tg').id, z.coerce.number().int().parse(c.req.param('id')), roomId));
  });

  app.route('/api', api);

  app.onError((err, c) => {
    if (err instanceof GameError) return c.json({ error: err.code }, 400);
    if (err instanceof z.ZodError) return c.json({ error: 'bad_request' }, 400);
    console.error(err);
    return c.json({ error: 'internal' }, 500);
  });

  return app;
}

export default createApp();

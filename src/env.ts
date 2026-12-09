import { z } from 'zod';

const schema = z.object({
  BOT_TOKEN: z.string().min(1),
  BOT_USERNAME: z.string().min(1),
  MINIAPP_NAME: z.string().min(1).default('app'),
  WEBHOOK_SECRET: z.string().min(8),
  WEBAPP_URL: z.string().url(),
  DATABASE_URL: z.string().min(1),
  BOT_MODE: z.enum(['webhook', 'polling']).default('webhook'),
  PORT: z.coerce.number().default(3000),
  DEV_AUTH: z.enum(['true', 'false']).default('false'),
});

export const env = schema.parse(process.env);

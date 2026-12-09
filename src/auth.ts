import { createHmac, timingSafeEqual } from 'node:crypto';

export interface TgUser { id: number; username?: string; first_name?: string }
export interface InitData { user: TgUser; startParam?: string }

/** Проверка подписи Telegram Mini App initData. https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app */
export function validateInitData(
  raw: string,
  botToken: string,
  maxAgeSec = 86_400,
  nowMs = Date.now(),
): InitData | null {
  const params = new URLSearchParams(raw);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calc = createHmac('sha256', secret).update(dataCheckString).digest();
  const given = Buffer.from(hash, 'hex');
  if (given.length !== calc.length || !timingSafeEqual(given, calc)) return null;

  const authDate = Number(params.get('auth_date'));
  if (!authDate || nowMs / 1000 - authDate > maxAgeSec) return null;

  const userJson = params.get('user');
  if (!userJson) return null;
  try {
    const user = JSON.parse(userJson) as TgUser;
    if (!Number.isSafeInteger(user.id)) return null;
    return { user, startParam: params.get('start_param') ?? undefined };
  } catch {
    return null;
  }
}

export const parseRef = (s?: string | null): number | undefined => {
  const m = s ? /^ref_(\d{1,15})$/.exec(s) : null;
  return m ? Number(m[1]) : undefined;
};

import type { VaultView } from './types';

declare global {
  interface Window {
    Telegram?: { WebApp?: any };
  }
}

export const tg = window.Telegram?.WebApp;
const q = new URLSearchParams(location.search);
export const MOCK = q.has('mock');
const BASE = import.meta.env.VITE_API_URL ?? '';

function authHeader(): string {
  if (tg?.initData) return `tma ${tg.initData}`;
  const dev = q.get('dev'); // локальная отладка в браузере: ?dev=123 (на сервере DEV_AUTH=true)
  return dev ? `dev ${dev}` : '';
}

export const ERRORS: Record<string, string> = {
  not_enough_resources: 'Не хватает ресурсов',
  no_capacity: 'Нет свободных мест — нужны жилые отсеки или друзья',
  max_rooms: 'Больше отсеков не влезет',
  max_level: 'Максимальный уровень',
  room_full: 'В отсеке нет свободных мест',
  room_has_no_work: 'Здесь нечего делать',
  unauthorized: 'Открой игру через Telegram',
};

export async function call(path: string, method: 'GET' | 'POST' = 'GET', body?: unknown): Promise<VaultView> {
  if (MOCK) {
    const { mockView } = await import('./mock');
    if (method !== 'GET') throw new Error('Это демо: действия отключены');
    return mockView;
  }
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: authHeader() },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(ERRORS[data.error] ?? 'Что-то пошло не так');
  return data as VaultView;
}

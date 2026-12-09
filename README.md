# Vault Bot — бэкенд Telegram-игры (Fallout Shelter-стайл)

Стек: TypeScript · Hono · grammY · Drizzle + Postgres. Без привязки к Vercel.

## Запуск локально
```bash
cp .env.example .env        # заполни BOT_TOKEN, BOT_USERNAME, WEBAPP_URL
docker compose up -d db
npm i
DATABASE_URL=postgres://vault:vault@localhost:5432/vault npm run db:migrate
npm run dev                 # бот в polling-режиме + API на :3000
```
Без Telegram API можно дёргать так (нужен `DEV_AUTH=true`):
`curl -H "Authorization: dev 1" localhost:3000/api/me`

## Деплой
**Vercel:** zero-config Hono — Vercel сам находит `export default` в `src/index.ts`. Импортируй репозиторий,
задай env из `.env.example` (DATABASE_URL — pooled-строка Neon/Supabase; BOT_MODE не задавай),
затем `npm run webhook -- https://<проект>.vercel.app`. Никаких Vercel-специфичных файлов в проекте нет.
Миграции гони отдельно: `npm run db:migrate` (берёт DATABASE_URL из .env).

**Любой VPS/Railway/Fly:** `docker compose up -d --build` (миграции применяются на старте), затем `npm run webhook -- https://домен`.

## API (Authorization: `tma <initData>`)
- `GET  /api/me` — вход, создание игрока (реферал из `start_param=ref_<id>`), состояние
- `POST /api/rooms {type}` · `POST /api/rooms/:id/upgrade`
- `POST /api/dwellers/:id/assign {roomId|null}` · `POST /api/dwellers/recruit`

## Реферальная механика
Друг по ссылке `t.me/<bot>/<app>?startapp=ref_<id>` → при его первом действии (постройка/назначение)
пригласивший получает +1 место, +1 жителя (если есть место) и крышки; друг — стартовый бонус.
Бонусные места ограничены `REFERRAL_CAPACITY_CAP` (src/game/config.ts).

## Mini App (`web/`)
React + Vite. Рисованные отсеки и жители — векторные компоненты (`web/src/Art.tsx`), предметы — пиксельарт из `web/src/sprites.json` (строки-матрицы с палитрой, добавляй свои).
```bash
cd web && npm i
cp .env.example .env        # VITE_API_URL=http://localhost:3000
npm run dev                 # http://localhost:5173/?mock  — демо без бэкенда
```
Локально с бэкендом: на сервере `DEV_AUTH=true` и `WEBAPP_URL=http://localhost:5173`, фронт открывать как `/?dev=123`.
Прод: отдельный проект на Vercel/Netlify/Cloudflare Pages с корнем `web/`, переменная `VITE_API_URL` = адрес API.
URL фронта прописать в `WEBAPP_URL` бэкенда и в BotFather (`/newapp`).

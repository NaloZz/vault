// Точка входа для Vercel (zero-config Hono ищет default export в src/index.ts)
// и общий экземпляр приложения для обычного Node-сервера (src/node.ts).
import { createApp } from './app.js';

export default createApp();

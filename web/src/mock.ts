import type { VaultView } from './types';

export const mockView: VaultView = {
  resources: { caps: 420, water: 88, food: 140, power: 95 },
  perHour: { caps: 16, water: 0, food: 18, power: 12 },
  storeLimit: { caps: 5000, water: 500, food: 500, power: 500 },
  capacity: 8, population: 5,
  referral: { count: 2, cap: 20 },
  rooms: [
    { id: 1, type: 'housing', level: 1, workers: 0, slots: 2, upgradeCost: { caps: 200, power: 50 } },
    { id: 2, type: 'diner', level: 1, workers: 2, slots: 2, upgradeCost: { caps: 240, power: 60 } },
    { id: 3, type: 'trading_post', level: 2, workers: 1, slots: 4, upgradeCost: { caps: 600, power: 150 } },
    { id: 4, type: 'generator', level: 1, workers: 1, slots: 2, upgradeCost: { caps: 240, power: 60 } },
    { id: 5, type: 'purifier', level: 1, workers: 0, slots: 2, upgradeCost: { caps: 240, power: 60 } },
  ],
  dwellers: [
    { id: 1, name: 'Нора Смит', level: 1, roomId: 2 },
    { id: 2, name: 'Рекс Грей', level: 1, roomId: 2 },
    { id: 3, name: 'Мэй Вольт', level: 1, roomId: 3 },
    { id: 4, name: 'Кай Стил', level: 1, roomId: 4 },
    { id: 5, name: 'Зоя Кроу', level: 1, roomId: null },
  ],
  catalog: [
    { type: 'housing', name: 'Жилой отсек', produces: null, cost: { caps: 200, power: 50 } },
    { type: 'generator', name: 'Генераторная', produces: 'power', cost: { caps: 240, power: 60 } },
    { type: 'purifier', name: 'Очиститель воды', produces: 'water', cost: { caps: 240, power: 60 } },
    { type: 'diner', name: 'Столовая', produces: 'food', cost: { caps: 240, power: 60 } },
    { type: 'trading_post', name: 'Торговый пост', produces: 'caps', cost: { caps: 450, power: 113 } },
  ],
  recruitCost: { food: 150, water: 150 },
  inviteLink: 'https://t.me/your_bot/app?startapp=ref_1',
};

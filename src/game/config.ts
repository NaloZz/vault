export const RESOURCES = ['caps', 'water', 'food', 'power'] as const;
export type ResourceKey = (typeof RESOURCES)[number];
export type Resources = Record<ResourceKey, number>;

export type RoomType = 'housing' | 'generator' | 'purifier' | 'diner' | 'trading_post';

export interface RoomDef {
  name: string;
  produces: ResourceKey | null;
  rate: number;      // ед/час на 1 уровень при полной эффективности
  capacity: number;  // сколько жителей даёт за уровень (только housing)
  baseCost: number;  // базовая цена в крышках
}

export const ROOM_TYPES: Record<RoomType, RoomDef> = {
  housing:      { name: 'Жилой отсек',      produces: null,    rate: 0,  capacity: 4, baseCost: 100 },
  generator:    { name: 'Генераторная',     produces: 'power', rate: 12, capacity: 0, baseCost: 120 },
  purifier:     { name: 'Очиститель воды',  produces: 'water', rate: 12, capacity: 0, baseCost: 120 },
  diner:        { name: 'Столовая',         produces: 'food',  rate: 12, capacity: 0, baseCost: 120 },
  trading_post: { name: 'Торговый пост',    produces: 'caps',  rate: 8,  capacity: 0, baseCost: 150 },
};

export const MAX_LEVEL = 5;
export const MAX_ROOMS = 12;
export const ROOM_SLOTS_PER_LEVEL = 2;   // рабочих мест на уровень комнаты
export const BASE_EFFICIENCY = 0.5;      // комната без рабочих работает вполсилы
export const WORKER_BONUS = 0.5;         // +50% за каждого рабочего

export const BASE_CAPACITY = 2;
export const REFERRAL_CAPACITY_CAP = 20; // потолок бонусных мест за друзей
export const REFERRAL_INVITER_CAPS = 100;
export const REFERRAL_INVITEE_CAPS = 100;

export const OFFLINE_CAP_HOURS = 8;
export const STORE_LIMIT: Resources = { caps: 5000, water: 500, food: 500, power: 500 };

export const START_RESOURCES: Resources = { caps: 200, water: 100, food: 100, power: 100 };
export const START_ROOMS: RoomType[] = ['housing', 'diner', 'trading_post'];
export const START_DWELLERS = 2;

export const NAMES_FIRST = ['Нора', 'Ник', 'Мэй', 'Рекс', 'Дарья', 'Макс', 'Лина', 'Тони', 'Ева', 'Кай', 'Зоя', 'Боб'];
export const NAMES_LAST = ['Смит', 'Райт', 'Вольт', 'Грей', 'Ржавый', 'Кроу', 'Стил', 'Новак', 'Беккер', 'Дым'];

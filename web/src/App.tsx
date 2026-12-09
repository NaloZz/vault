import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { call, tg, MOCK } from './api';
import type { Cost, ResKey, VaultView } from './types';
import { Sprite, type SpriteName } from './Sprite';
import { Dweller, RoomArt, VaultDoor } from './Art';

const RES: ResKey[] = ['caps', 'water', 'food', 'power'];
const ICON: Record<ResKey, SpriteName> = { caps: 'cap', water: 'water', food: 'food', power: 'power' };
const buzz = (k: 'light' | 'medium' = 'light') => tg?.HapticFeedback?.impactOccurred(k);

function CostView({ cost }: { cost: Cost }) {
  return (
    <span className="cost">
      {RES.filter((k) => cost[k]).map((k) => (
        <span key={k} className="cost-i"><Sprite name={ICON[k]} scale={2} />{cost[k]}</span>
      ))}
    </span>
  );
}

const canPay = (res: VaultView['resources'], cost: Cost | null) => !!cost && RES.every((k) => res[k] >= (cost[k] ?? 0));

function Sheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<VaultView | null>(null);
  const [tab, setTab] = useState<'vault' | 'dwellers' | 'friends'>('vault');
  const [roomId, setRoomId] = useState<number | null>(null);
  const [building, setBuilding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const syncedAt = useRef(Date.now());

  const apply = (v: VaultView) => { syncedAt.current = Date.now(); setView(v); };
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2200); };

  useEffect(() => {
    tg?.ready(); tg?.expand();
    const load = () => call('/me').then(apply).catch((e) => say(e.message));
    load();
    const t = setInterval(load, 30_000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(t); clearInterval(tick); };
  }, []);

  const act = useCallback(async (path: string, body?: unknown) => {
    if (busy) return;
    setBusy(true);
    try { apply(await call(path, 'POST', body ?? {})); buzz(); }
    catch (e: any) { say(e.message); tg?.HapticFeedback?.notificationOccurred('error'); }
    finally { setBusy(false); }
  }, [busy]);

  // плавный счётчик: между синхронизациями дорисовываем прирост локально
  const live = useMemo(() => {
    if (!view) return null;
    const h = Math.min((now - syncedAt.current) / 3_600_000, 8);
    const out = { ...view.resources };
    for (const k of RES) if (out[k] < view.storeLimit[k]) out[k] = Math.min(view.resources[k] + view.perHour[k] * h, view.storeLimit[k]);
    return out;
  }, [view, now]);

  if (!view || !live) return <div className="loading"><VaultDoor /><p>Открываем гермодверь…</p></div>;

  const room = view.rooms.find((r) => r.id === roomId) ?? null;
  const workable = view.rooms.filter((r) => view.catalog.find((c) => c.type === r.type)?.produces);
  const nameOf = (type: string) => view.catalog.find((c) => c.type === type)?.name ?? type;
  const free = view.capacity - view.population;

  const share = () => {
    const link = view.inviteLink ?? '';
    const text = 'Заходи в моё убежище — каждый новый житель делает его больше!';
    const url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
    if (tg?.openTelegramLink) tg.openTelegramLink(url);
    else navigator.clipboard?.writeText(link).then(() => say('Ссылка скопирована'));
  };

  return (
    <div className="app">
      <header className="top">
        <div className="res">
          {RES.map((k) => (
            <div key={k} className="res-i">
              <Sprite name={ICON[k]} scale={3} />
              <b>{Math.floor(live[k])}</b>
              <small>{view.perHour[k] > 0 ? `+${view.perHour[k]}/ч` : ' '}</small>
            </div>
          ))}
        </div>
        <div className="pop">👥 {view.population}/{view.capacity}</div>
      </header>

      <main>
        {tab === 'vault' && (
          <>
            <div className="ground"><VaultDoor /><h1>УБЕЖИЩЕ</h1></div>
            <div className="cutaway">
              <div className="grid">
                {view.rooms.map((r) => {
                  const ds = view.dwellers.filter((d) => d.roomId === r.id);
                  const isHome = r.type === 'housing';
                  return (
                    <button key={r.id} className="room" onClick={() => { setRoomId(r.id); buzz(); }}>
                      <RoomArt type={r.type} />
                      <span className="lvl">ур.{r.level}</span>
                      <div className="room-body">
                        <strong>{nameOf(r.type)}</strong>
                        {isHome ? <small>+{4 * r.level} мест</small> : (
                          <div className="crew">
                            {Array.from({ length: r.slots }).map((_, i) =>
                              ds[i] ? <Dweller key={i} id={ds[i].id} size={26} /> : <Dweller key={i} id={0} size={26} empty />)}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
                <button className="room add" onClick={() => setBuilding(true)}>＋<small>Построить отсек</small></button>
              </div>
            </div>
          </>
        )}

        {tab === 'dwellers' && (
          <section className="panel">
            <h2>Жители</h2>
            {view.dwellers.map((d) => (
              <div key={d.id} className="row">
                <Dweller id={d.id} size={44} />
                <div className="grow"><strong>{d.name}</strong><small>ур.{d.level}</small></div>
                <select
                  value={d.roomId ?? ''} disabled={busy}
                  onChange={(e) => act(`/dwellers/${d.id}/assign`, { roomId: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">Без дела</option>
                  {workable.map((r) => <option key={r.id} value={r.id}>{nameOf(r.type)} #{r.id} ({r.workers}/{r.slots})</option>)}
                </select>
              </div>
            ))}
            <button className="btn" disabled={busy || free <= 0 || !canPay(live, view.recruitCost)} onClick={() => act('/dwellers/recruit')}>
              Принять жителя <CostView cost={view.recruitCost} />
            </button>
            {free <= 0 && <p className="hint">Мест нет. Построй жилой отсек или позови друга.</p>}
          </section>
        )}

        {tab === 'friends' && (
          <section className="panel">
            <h2>Вербовка</h2>
            <p>Каждый друг, который зашёл по твоей ссылке и начал играть, даёт убежищу <b>+1 место</b> и нового жителя, а тебе — крышки.</p>
            <div className="bar"><i style={{ width: `${(view.referral.count / view.referral.cap) * 100}%` }} /></div>
            <p className="hint">Друзей привлечено: {view.referral.count} из {view.referral.cap} бонусных мест</p>
            <button className="btn big" onClick={share}>Позвать друга</button>
            <div className="arsenal">
              <h3>Склад <small>(скоро: торговля)</small></h3>
              <div className="items"><Sprite name="pistol" scale={5} /><Sprite name="rifle" scale={4} /><Sprite name="wrench" scale={5} /></div>
            </div>
          </section>
        )}
      </main>

      <nav className="tabs">
        {([['vault', 'Убежище'], ['dwellers', 'Жители'], ['friends', 'Друзья']] as const).map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); buzz(); }}>{label}</button>
        ))}
      </nav>

      {room && (
        <Sheet onClose={() => setRoomId(null)}>
          <h2>{nameOf(room.type)} <small>ур.{room.level}</small></h2>
          {room.type !== 'housing' && (
            <>
              <p className="hint">Рабочие места: {room.workers}/{room.slots}</p>
              <div className="chips">
                {view.dwellers.map((d) => {
                  const here = d.roomId === room.id;
                  return (
                    <button key={d.id} className={`chip ${here ? 'on' : ''}`} disabled={busy}
                      onClick={() => act(`/dwellers/${d.id}/assign`, { roomId: here ? null : room.id })}>
                      <Dweller id={d.id} size={28} />{d.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {room.upgradeCost ? (
            <button className="btn" disabled={busy || !canPay(live, room.upgradeCost)} onClick={() => act(`/rooms/${room.id}/upgrade`)}>
              <Sprite name="wrench" scale={2} /> Улучшить <CostView cost={room.upgradeCost} />
            </button>
          ) : <p className="hint">Максимальный уровень</p>}
        </Sheet>
      )}

      {building && (
        <Sheet onClose={() => setBuilding(false)}>
          <h2>Построить отсек</h2>
          {view.catalog.map((c) => (
            <button key={c.type} className="row build" disabled={busy || !canPay(live, c.cost)}
              onClick={async () => { await act('/rooms', { type: c.type }); setBuilding(false); }}>
              <div className="thumb"><RoomArt type={c.type} /></div>
              <div className="grow"><strong>{c.name}</strong><CostView cost={c.cost} /></div>
            </button>
          ))}
        </Sheet>
      )}

      {toast && <div className="toast">{toast}</div>}
      {MOCK && <div className="demo">DEMO</div>}
    </div>
  );
}

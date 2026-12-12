import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { call, tg, MOCK } from './api';
import type { Cost, ResKey, VaultView, RoomView } from './types';
import { RoomArt } from './Art';
import { Dweller as DwellerPortrait, Mole, Fx } from './Life';

const RES: ResKey[] = ['caps', 'water', 'food', 'power'];
const LABEL: Record<ResKey, string> = { caps: 'Крышки', water: 'Вода', food: 'Провиант', power: 'Энергия' };
const buzz = (k: 'light' | 'medium' = 'medium') => tg?.HapticFeedback?.impactOccurred(k);
const roomNames: Record<string, string> = { generator: 'Генераторная', housing: 'Жилой отсек', diner: 'Столовая', purifier: 'Очиститель воды', trading_post: 'Торговый пост' };
const tips = ['Тише едешь — дальше будешь. Распредели жителей по рабочим местам.', 'Генераторная любит золотые крышки. Улучши её, чтобы добывать больше энергии.', 'Позови друзей: каждый новый житель помогает убежищу расти.', 'Не забывай строить жилые отсеки — крыша над головой важна даже под землёй.'];

function CostView({ cost }: { cost: Cost }) {
  return <span className="cost">{RES.filter((k) => cost[k]).map((k) => `${LABEL[k]} ${cost[k]}`).join('  ')}</span>;
}
const canPay = (res: VaultView['resources'], cost: Cost | null) => !!cost && RES.every((k) => res[k] >= (cost[k] ?? 0));
function Meter({ label, value, max, note }: { label: string; value: number; max: number; note?: string }) {
  const p = Math.min(100, (value / Math.max(1, max)) * 100);
  return <div className={`meter ${p < 20 ? 'low' : ''}`}><span>{label}</span><b>{value}<small>/{max}</small></b><i><u style={{ width: `${p}%` }} /></i>{note && <em>{note}</em>}</div>;
}

export default function App() {
  const [view, setView] = useState<VaultView | null>(null);
  const [tab, setTab] = useState<'vault' | 'dwellers' | 'build' | 'friends'>('vault');
  const [roomId, setRoomId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [floaters, setFloaters] = useState<{ id: number; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [tip, setTip] = useState(0);
  const syncedAt = useRef(Date.now());
  const floaterId = useRef(0);

  const apply = useCallback((v: VaultView) => { syncedAt.current = Date.now(); setView(v); }, []);
  const say = useCallback((message: string) => { setToast(message); window.setTimeout(() => setToast(null), 2300); }, []);

  useEffect(() => {
    tg?.ready?.(); tg?.expand?.();
    try { tg?.requestFullscreen?.(); } catch { /* SDK version may not support fullscreen */ }
    try { tg?.disableVerticalSwipes?.(); } catch { /* supported by recent Telegram clients */ }
    const load = () => call('/me').then(apply).catch((e) => say(e.message));
    load();
    const poll = window.setInterval(load, 30_000), tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, [apply, say]);

  const act = useCallback(async (path: string, body?: unknown) => {
    if (busy) return;
    setBusy(true);
    try {
      const before = view?.resources;
      const next = await call(path, 'POST', body ?? {});
      apply(next); buzz('medium');
      if (before) {
        const changed = RES.map((k) => ({ key: k, value: Math.floor(next.resources[k] - before[k]) })).filter((x) => x.value !== 0);
        if (changed.length) {
          const id = ++floaterId.current;
          const text = changed.map(({ key, value }) => `${value > 0 ? '+' : ''}${value} ${key === 'caps' ? 'крыш.' : key === 'power' ? 'эн.' : key === 'water' ? 'воды' : 'еды'}`).join(' · ');
          setFloaters((current) => [...current, { id, text }]);
          window.setTimeout(() => setFloaters((current) => current.filter((f) => f.id !== id)), 2100);
        }
      }
    } catch (e: any) { say(e.message); tg?.HapticFeedback?.notificationOccurred?.('error'); }
    finally { setBusy(false); }
  }, [apply, busy, say, view]);

  const live = useMemo(() => {
    if (!view) return null;
    const hours = Math.min((now - syncedAt.current) / 3_600_000, 8), out = { ...view.resources };
    for (const key of RES) if (out[key] < view.storeLimit[key]) out[key] = Math.min(view.resources[key] + view.perHour[key] * hours, view.storeLimit[key]);
    return out;
  }, [view, now]);
  if (!view || !live) return <div className="boot"><p>&gt; ОТКРЫВАЕМ ГЕРМОДВЕРЬ<span className="cursor" /></p>{toast && <p>! {toast}</p>}</div>;

  const moleRoom = view.rooms[Math.floor(now / 9000) % Math.max(1, view.rooms.length)]?.id;
  const room = view.rooms.find((r) => r.id === roomId);
  const free = Math.max(0, view.capacity - view.population);
  const idle = view.dwellers.filter((d) => !d.roomId).length;
  const nameOf = (type: string) => roomNames[type] ?? view.catalog.find((c) => c.type === type)?.name ?? type;
  const go = (t: typeof tab) => { setTab(t); setRoomId(null); buzz('light'); };
  const share = () => {
    const link = view.inviteLink;
    if (!link) return say('Ссылка пока не готова');
    if (tg?.openTelegramLink) tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Заходи в моё убежище')}`);
    else navigator.clipboard?.writeText(link).then(() => say('Ссылка скопирована')).catch(() => say(link));
  };
  const goal = idle ? `Назначить свободных жителей: ${idle}` : free === 0 ? 'Расширить жильё: мест нет' : 'Принять нового жителя';

  return <div className="device">
    <div className="screen">
      <header>
        <h1>УБЕЖИЩЕ 101</h1>
        <div className="meters">
          <Meter label="ЖИТЕЛИ" value={view.population} max={view.capacity} />
          {RES.map((k) => <Meter key={k} label={LABEL[k].toUpperCase()} value={Math.floor(live[k])} max={view.storeLimit[k]} note={view.perHour[k] ? `+${view.perHour[k]}/ч` : undefined} />)}
        </div>
      </header>

      <main>
        {tab === 'vault' && !room && <>
          <button className="goal" onClick={() => go(idle ? 'dwellers' : free === 0 ? 'build' : 'dwellers')}>&gt; {goal}<span className="cursor" /></button>
          <div className="bunker"><i className="lift" />
            {view.rooms.map((r) => <button key={r.id} className="room" onClick={() => { setRoomId(r.id); buzz('light'); }}>
              <span className="room-head"><b>{nameOf(r.type)}</b><small>ур.{r.level}</small></span>
              <span className="room-view"><RoomArt type={r.type} /><Fx type={r.type} active={r.workers > 0 || r.type === 'housing'} />
                <span className="cast">{view.dwellers.filter((d) => d.roomId === r.id).slice(0, 3).map((d) => <DwellerPortrait key={d.id} id={d.id} size={44} />)}</span></span>
              {r.id === moleRoom && <span className="mole-pop" onClick={(e) => { e.stopPropagation(); buzz('medium'); say(`Крот Штырь: ${goal.toLowerCase()}. ${tips[Math.floor(now / 1000) % tips.length]}`); }}><Mole /></span>}
              <span className="room-foot">{r.type === 'housing' ? `+${4 * r.level} мест` : `смена ${'■'.repeat(r.workers)}${'□'.repeat(Math.max(0, r.slots - r.workers))}`}</span>
            </button>)}
            <button className="room empty" onClick={() => go('build')}>+ пустая порода<br />построить отсек</button>
          </div>
        </>}

        {tab === 'vault' && room && <section>
          <button onClick={() => setRoomId(null)}>&lt; назад к плану</button>
          <h2>{nameOf(room.type)}, уровень {room.level}</h2>
          <div className="room-view big"><RoomArt type={room.type} /></div>
          {room.type !== 'housing' && <><p>Смена: {room.workers}/{room.slots}. Нажми на жителя, чтобы поставить или снять.</p>
            <div className="chips">{view.dwellers.map((d) => <button key={d.id} className={d.roomId === room.id ? 'on' : ''} disabled={busy || (room.workers >= room.slots && d.roomId !== room.id)} onClick={() => act(`/dwellers/${d.id}/assign`, { roomId: d.roomId === room.id ? null : room.id })}>{d.name}</button>)}</div></>}
          {room.upgradeCost ? <button className="primary" disabled={busy || !canPay(live, room.upgradeCost)} onClick={() => act(`/rooms/${room.id}/upgrade`)}>Улучшить до ур. {room.level + 1}<CostView cost={room.upgradeCost} /></button> : <p>Максимальный уровень.</p>}
        </section>}

        {tab === 'dwellers' && <section>
          <h2>Личный состав</h2>
          {view.dwellers.map((d) => <label className="row" key={d.id}><DwellerPortrait id={d.id} size={40} /><span>{d.name}<small>уровень {d.level}</small></span>
            <select value={d.roomId ?? ''} disabled={busy} onChange={(e) => act(`/dwellers/${d.id}/assign`, { roomId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">без дела</option>{view.rooms.filter((r) => r.type !== 'housing').map((r) => <option key={r.id} value={r.id}>{nameOf(r.type)} {r.workers}/{r.slots}</option>)}
            </select></label>)}
          <button className="primary" disabled={busy || !free || !canPay(live, view.recruitCost)} onClick={() => act('/dwellers/recruit')}>Принять жителя<CostView cost={view.recruitCost} /></button>
          {!free && <p>Мест нет: построй жилой отсек или позови друга.</p>}
        </section>}

        {tab === 'build' && <section>
          <h2>Чертежи отсеков</h2>
          {view.catalog.map((c) => <button className="row" key={c.type} disabled={busy || !canPay(live, c.cost)} onClick={async () => { await act('/rooms', { type: c.type }); setTab('vault'); }}>
            <span className="thumb room-view"><RoomArt type={c.type} /></span>
            <span>{c.name}<small>{c.produces ? `даёт: ${LABEL[c.produces].toLowerCase()}` : 'жилые места'}</small><CostView cost={c.cost} /></span>
          </button>)}
        </section>}

        {tab === 'friends' && <section>
          <h2>Радиосвязь</h2>
          <p>Каждый друг, вошедший по твоей ссылке, пополняет убежище.</p>
          <Meter label="ДРУЗЬЯ" value={view.referral.count} max={view.referral.cap} />
          <code>{view.inviteLink || 'ссылка формируется…'}</code>
          <button className="primary" onClick={share}>Отправить приглашение</button>
        </section>}
      </main>

      <nav>{([['vault', 'План'], ['dwellers', 'Жители'], ['build', 'Стройка'], ['friends', 'Связь']] as const).map(([t, l]) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => go(t)}>{l}</button>)}</nav>
      {toast && <div className="toast" role="status">! {toast}</div>}
      {floaters.map((f) => <div className="toast gain" key={f.id}>{f.text}</div>)}
    </div>
  </div>;
}

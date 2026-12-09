import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { call, tg, MOCK } from './api';
import type { Cost, ResKey, VaultView, RoomView } from './types';
import { Sprite, type SpriteName } from './Sprite';
import { DwellerPortrait, RoomArt, RoomIcon, SpyAgent, VaultDoor } from './Art';

const RES: ResKey[] = ['caps', 'water', 'food', 'power'];
const ICON: Record<ResKey, SpriteName> = { caps: 'cap', water: 'water', food: 'food', power: 'power' };
const LABEL: Record<ResKey, string> = { caps: 'Крышки', water: 'Вода', food: 'Провиант', power: 'Энергия' };
const buzz = (k: 'light' | 'medium' = 'medium') => tg?.HapticFeedback?.impactOccurred(k);
const roomNames: Record<string, string> = { generator: 'Генераторная', housing: 'Жилой отсек', diner: 'Столовая', purifier: 'Очиститель воды', trading_post: 'Торговый пост' };
const tips = ['Тише едешь — дальше будешь. Распредели жителей по рабочим местам.', 'Генераторная любит золотые крышки. Улучши её, чтобы добывать больше энергии.', 'Позови друзей: каждый новый житель помогает убежищу расти.', 'Не забывай строить жилые отсеки — крыша над головой важна даже под землёй.'];

function CostView({ cost }: { cost: Cost }) {
  return <span className="cost">{RES.filter((k) => cost[k]).map((k) => <span key={k} className="cost-i"><Sprite name={ICON[k]} scale={2} />{cost[k]}</span>)}</span>;
}
const canPay = (res: VaultView['resources'], cost: Cost | null) => !!cost && RES.every((k) => res[k] >= (cost[k] ?? 0));
function Sheet({ onClose, children, className = '' }: { onClose: () => void; children: React.ReactNode; className?: string }) {
  return <div className="overlay" onClick={onClose}><div className={`sheet ${className}`} onClick={(e) => e.stopPropagation()}><button className="close" onClick={onClose} aria-label="Закрыть">×</button>{children}</div></div>;
}
function PeopleMark() { return <svg className="people-pixel" viewBox="0 0 20 18" shapeRendering="crispEdges" aria-hidden="true"><path fill="#f4ce71" d="M2 5h5V1h5v4h5v5h-3v7H5v-7H2zM0 13h4v4H0zm16 0h4v4h-4z"/><path fill="#33291d" d="M4 4h3V2H4zm8 0h3V2h-3z"/></svg>; }

export default function App() {
  const [view, setView] = useState<VaultView | null>(null);
  const [tab, setTab] = useState<'vault' | 'dwellers' | 'friends'>('vault');
  const [roomId, setRoomId] = useState<number | null>(null);
  const [building, setBuilding] = useState(false);
  const [recruiting, setRecruiting] = useState(false);
  const [upgradeMode, setUpgradeMode] = useState(false);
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
    try { tg?.lockOrientation?.(); } catch { /* supported by recent Telegram clients */ }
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
  if (!view || !live) return <div className="loading"><VaultDoor/><p>Открываем гермодверь…</p></div>;

  const selectedRoom = view.rooms.find((r) => r.id === roomId) ?? null;
  const free = view.capacity - view.population;
  const nameOf = (type: string) => roomNames[type] ?? view.catalog.find((c) => c.type === type)?.name ?? type;
  const share = () => {
    const link = view.inviteLink ?? '';
    if (!link) return say('Ссылка пока не готова');
    const url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Заходи в моё убежище — вместе переживём любой Пустошь!')}`;
    if (tg?.openTelegramLink) tg.openTelegramLink(url);
    else navigator.clipboard?.writeText(link).then(() => say('Ссылка скопирована')).catch(() => say(link));
  };
  const openRoom = (room: RoomView) => { setRoomId(room.id); setUpgradeMode(false); buzz('light'); };
  const floors: (RoomView | undefined)[][] = [];
  for (let i = 0; i < view.rooms.length; i += 2) floors.push([view.rooms[i], view.rooms[i + 1]]);

  return <div className="app">
    <header className="topbar">
      <div className="brand"><div className="crest"><VaultDoor/></div><div><b>УБЕЖИЩЕ <span>101</span></b><small>ВЫЖИВАЙ · СТРОЙ · РАСТИ</small></div></div>
      <div className="resource-row">
        {RES.map((key) => <div className="resource" key={key} title={LABEL[key]}>
          <div className="resource-head"><Sprite name={ICON[key]} scale={2}/><b>{Math.floor(live[key]).toLocaleString('ru-RU')}</b><small className={view.perHour[key] > 0 ? 'gain' : ''}>{view.perHour[key] > 0 ? `+${view.perHour[key]}/ч` : '—'}</small></div>
          <div className="resource-track"><i className={`fill fill-${key}`} style={{ width: `${Math.min(100, live[key] / Math.max(1, view.storeLimit[key]) * 100)}%` }}/></div>
        </div>)}
        <div className="resource population"><div className="resource-head"><PeopleMark/><b>{view.population}/{view.capacity}</b><small>ЖИТЕЛИ</small></div><div className="resource-track"><i className="fill fill-pop" style={{ width: `${Math.min(100, view.population / Math.max(1, view.capacity) * 100)}%` }}/></div></div>
      </div>
      <button className="settings-button" title="Состояние убежища" onClick={() => say(`Свободно мест: ${Math.max(0, free)}`)}>⚙</button>
    </header>

    <main className="world">
      <aside className="story-panel">
        <div className="story-tag">ЗАСЕКРЕЧЕНО <span>★</span></div>
        <button className="speech" onClick={() => { setTip((tip + 1) % tips.length); buzz('light'); }}><span className="speech-mark">РАПОРТ АГЕНТА</span>{tips[tip]}<i/></button>
        <SpyAgent onClick={() => setRecruiting(true)}/>
        <div className="agent-caption"><b>АГЕНТ «ФЕДОРА»</b><small>Коснись, чтобы завербовать</small></div>
        <div className="story-stamp">СЕКРЕТНО<br/><span>V-101</span></div>
      </aside>

      <section className="vault-area" aria-label="План убежища">
        <div className="rock-edge rock-left"/><div className="rock-edge rock-right"/>
        <div className="vault-title"><div className="title-mark"><VaultDoor/></div><div><h1>УБЕЖИЩЕ</h1><span>СЕКТОР 01 <i/> УРОВЕНЬ ЖИЗНЕОБЕСПЕЧЕНИЯ: СТАБИЛЕН</span></div><div className="title-light"/></div>
        <div className="bunker-scroll"><div className="bunker">
          {floors.length === 0 && <div className="empty-vault"><p>Глубоко под землёй ждёт ваш первый отсек.</p><button className="gold-button" onClick={() => setBuilding(true)}>＋ Построить первый отсек</button></div>}
          {floors.map((pair, floorIndex) => <div className="floor-row" key={floorIndex}>
            <div className="floor-side"><span>ЭТАЖ {String(floors.length - floorIndex).padStart(2, '0')}</span><i/></div>
            {pair[0] ? <RoomCard room={pair[0]} name={nameOf(pair[0].type)} dwellers={view.dwellers.filter((d) => d.roomId === pair[0]!.id)} onClick={() => openRoom(pair[0]!)} /> : <div className="room-placeholder"/>}
            <div className="elevator"><div className="shaft-line"/><div className="elevator-cabin"><span>V</span><i/><i/></div><div className="elevator-sign">ЛИФТ</div></div>
            {pair[1] ? <RoomCard room={pair[1]} name={nameOf(pair[1].type)} dwellers={view.dwellers.filter((d) => d.roomId === pair[1]!.id)} onClick={() => openRoom(pair[1]!)} /> : <button className="add-room" onClick={() => setBuilding(true)}><span>＋</span> НОВЫЙ ОТСЕК</button>}
          </div>)}
          <div className="foundation"><span/><i>ФУНДАМЕНТ · СЕКТОР 101</i><span/></div>
        </div></div>
        <div className="vault-footer"><span><i className="status-dot"/> СИСТЕМЫ В НОРМЕ</span><span>КОМАНДНЫЙ УРОВЕНЬ <b>01</b></span></div>
      </section>

      <aside className="mission-panel"><div className="mission-head"><span>ЦЕЛЬ СМЕНЫ</span><b>01</b></div><div className="mission-card"><div className="check-square">✓</div><div><b>Развивай убежище</b><small>Улучшай отсеки и помогай жителям.</small></div></div><div className="mission-stat"><span>НАСЕЛЕНИЕ</span><b>{view.population} / {view.capacity}</b><div><i style={{ width: `${Math.min(100, view.population / Math.max(1, view.capacity) * 100)}%` }}/></div></div><div className="dossier"><div className="dossier-seal">V</div><span>ЛИЧНОЕ ДЕЛО</span><b>Новые лица<br/>укрепляют сектор.</b><button onClick={() => setRecruiting(true)}>ВЕРБОВАТЬ ДРУЗЕЙ →</button></div></aside>
    </main>

    <nav className="dock" aria-label="Действия убежища">
      <button onClick={() => { setBuilding(true); buzz('light'); }}><span className="dock-icon">＋</span><span>СТРОИТЬ</span></button>
      <button className={upgradeMode ? 'selected' : ''} onClick={() => { setUpgradeMode(true); setTab('vault'); say('Выбери отсек для улучшения'); buzz('light'); }}><span className="dock-icon">⬆</span><span>УЛУЧШИТЬ</span></button>
      <button onClick={() => { setTab('dwellers'); setUpgradeMode(false); buzz('light'); }}><span className="dock-icon">⚒</span><span>НАЗНАЧИТЬ</span></button>
      <button className={tab === 'dwellers' ? 'selected' : ''} onClick={() => { setTab('dwellers'); buzz('light'); }}><span className="dock-icon">♟</span><span>ЖИТЕЛИ</span></button>
      <button className={tab === 'friends' ? 'selected' : ''} onClick={() => { setTab('friends'); buzz('light'); }}><span className="dock-icon">♧</span><span>ДРУЗЬЯ</span></button>
    </nav>

    {tab === 'dwellers' && <section className="overlay content-overlay" onClick={() => setTab('vault')}><div className="content-sheet" onClick={(e) => e.stopPropagation()}><button className="close" onClick={() => setTab('vault')}>×</button><div className="sheet-eyebrow">ЛИЧНЫЙ СОСТАВ · {view.dwellers.length} ЧЕЛ.</div><h2>Жители убежища</h2><p className="sheet-intro">Назначай людей в отсеки, чтобы поддерживать работу систем.</p>
      <div className="dweller-list">{view.dwellers.map((d) => <div className="dweller-row" key={d.id}><DwellerPortrait id={d.id} size={46}/><div className="grow"><b>{d.name}</b><small>Житель · уровень {d.level}</small></div><select value={d.roomId ?? ''} disabled={busy} onChange={(e) => act(`/dwellers/${d.id}/assign`, { roomId: e.target.value ? Number(e.target.value) : null })}><option value="">Без дела</option>{view.rooms.filter((r) => r.type !== 'housing').map((r) => <option key={r.id} value={r.id}>{nameOf(r.type)} ({r.workers}/{r.slots})</option>)}</select></div>)}</div>
      <div className="recruit-row"><span>Мест свободно <b>{Math.max(0, free)}</b></span><button disabled={busy || free <= 0 || !canPay(live, view.recruitCost)} onClick={() => act('/dwellers/recruit')}>＋ ПРИНЯТЬ ЖИТЕЛЯ <CostView cost={view.recruitCost}/></button></div>{free <= 0 && <small className="muted">Построй жилой отсек или позови друга, чтобы освободить место.</small>}
    </div></section>}
    {tab === 'friends' && <section className="overlay content-overlay" onClick={() => setTab('vault')}><div className="content-sheet friend-sheet" onClick={(e) => e.stopPropagation()}><button className="close" onClick={() => setTab('vault')}>×</button><div className="sheet-eyebrow">ПРОТОКОЛ ВЕРБОВКИ</div><h2>Позови своих</h2><p className="sheet-intro">Друзья, вступившие в убежище по вашей ссылке, пополняют ряды жителей и укрепляют сектор.</p><div className="referral-count"><div className="referral-people"><PeopleMark/></div><div><b>{view.referral.count} <small>/ {view.referral.cap}</small></b><span>друзей привлечено</span></div><div className="referral-progress"><i style={{ width: `${Math.min(100, view.referral.count / Math.max(1, view.referral.cap) * 100)}%` }}/></div></div><div className="invite-link"><span>ВАША ПЕРСОНАЛЬНАЯ ССЫЛКА</span><code>{view.inviteLink || 'Ссылка формируется…'}</code></div><button className="gold-button invite-button" onClick={share}>✉ ПЕРЕДАТЬ СЕКРЕТНУЮ ССЫЛКУ</button><div className="bonus-note"><span>★</span><p>За каждого друга — новый житель и больше возможностей для убежища.</p></div></div></section>}

    {selectedRoom && <Sheet className="room-sheet" onClose={() => { setRoomId(null); setUpgradeMode(false); }}><div className="sheet-eyebrow">СЕКТОР · ОТСЕК {selectedRoom.id}</div><h2><RoomIcon type={selectedRoom.type}/>{nameOf(selectedRoom.type)} <small>УР. {selectedRoom.level}</small></h2><RoomArt type={selectedRoom.type}/>
      {selectedRoom.type !== 'housing' && <><p className="sheet-intro">Рабочие места: <b>{selectedRoom.workers}/{selectedRoom.slots}</b></p><div className="chip-list">{view.dwellers.map((d) => <button key={d.id} className={`dweller-chip ${d.roomId === selectedRoom.id ? 'on' : ''}`} disabled={busy || selectedRoom.workers >= selectedRoom.slots && d.roomId !== selectedRoom.id} onClick={() => act(`/dwellers/${d.id}/assign`, { roomId: d.roomId === selectedRoom.id ? null : selectedRoom.id })}><DwellerPortrait id={d.id} size={32}/><span>{d.name.split(' ')[0]}</span>{d.roomId === selectedRoom.id && <b>✓</b>}</button>)}</div></>}
      {selectedRoom.upgradeCost ? <button className="gold-button upgrade-button" disabled={busy || !canPay(live, selectedRoom.upgradeCost)} onClick={() => act(`/rooms/${selectedRoom.id}/upgrade`)}><span>⬆ УЛУЧШИТЬ ДО УР. {selectedRoom.level + 1}</span><CostView cost={selectedRoom.upgradeCost}/></button> : <p className="muted">Максимальный уровень отсека.</p>}
    </Sheet>}

    {building && <Sheet className="build-sheet" onClose={() => setBuilding(false)}><div className="sheet-eyebrow">РАСШИРЕНИЕ СЕКТОРА</div><h2>Построить отсек</h2><p className="sheet-intro">Выбери модуль для нового этажа.</p>{view.catalog.map((item) => <button key={item.type} className="build-option" disabled={busy || !canPay(live, item.cost)} onClick={async () => { await act('/rooms', { type: item.type }); setBuilding(false); }}><div className="build-thumb"><RoomArt type={item.type}/></div><div className="grow"><b>{item.name}</b><small>{item.produces ? `Производство: ${LABEL[item.produces]}` : 'Дополнительные жилые места'}</small><CostView cost={item.cost}/></div><span className="option-arrow">›</span></button>)}</Sheet>}
    {recruiting && <Sheet className="recruit-sheet" onClose={() => setRecruiting(false)}><div className="sheet-eyebrow">АГЕНТСКАЯ СЕТЬ · V-101</div><div className="recruit-hero"><SpyAgent onClick={() => setRecruiting(false)}/><div><h2>Нужны надёжные люди.</h2><p>Каждый приглашённый друг может стать частью команды убежища.</p></div></div><div className="referral-count"><div className="referral-people"><PeopleMark/></div><div><b>{view.referral.count} <small>/ {view.referral.cap}</small></b><span>друзей уже привлечено</span></div><div className="referral-progress"><i style={{ width: `${Math.min(100, view.referral.count / Math.max(1, view.referral.cap) * 100)}%` }}/></div></div><div className="invite-link"><span>ПЕРСОНАЛЬНАЯ ССЫЛКА</span><code>{view.inviteLink || 'Ссылка формируется…'}</code></div><button className="gold-button invite-button" onClick={share}>✉ ПОЗВАТЬ ДРУГА</button></Sheet>}
    {toast && <div className="toast">{toast}</div>}{floaters.map((item) => <div className="resource-floater" key={item.id}>{item.text}</div>)}{MOCK && <div className="demo">ДЕМО</div>}
  </div>;
}

function RoomCard({ room, name, dwellers, onClick }: { room: RoomView; name: string; dwellers: VaultView['dwellers']; onClick: () => void }) {
  return <button className={`room-card room-${room.type}`} onClick={onClick}>
    <div className="room-head"><RoomIcon type={room.type}/><b>{name}</b><span className="room-level">УР. {room.level}</span><div className="worker-lights" title={`${room.workers}/${room.slots} рабочих`}>{Array.from({ length: Math.max(1, room.slots) }, (_, index) => <i key={index} className={index < room.workers ? 'lit' : ''}/>)}</div></div>
    <div className="room-interior"><RoomArt type={room.type}/><div className="room-cast">{dwellers.slice(0, 3).map((dweller, index) => <DwellerPortrait key={dweller.id} id={dweller.id} size={64} className={`room-dweller dweller-${index}`}/>)}</div>{room.type === 'generator' && <span className="power-badge">⚡</span>}{room.type === 'housing' && <span className="heart-badge">♥</span>}</div>
    <div className="room-foot"><span className="unassigned">{dwellers.length ? `${dwellers.length} РАБОЧИХ · ${room.workers}/${room.slots}` : room.type === 'housing' ? `+${4 * room.level} МЕСТ ДЛЯ ЖИТЕЛЕЙ` : 'НЕТ НАЗНАЧЕННЫХ РАБОЧИХ'}</span><span className="room-open">ОТКРЫТЬ ↗</span></div>
  </button>;
}

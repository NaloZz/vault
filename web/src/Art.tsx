import { useState } from 'react';

const SKIN = ['#f2c29b', '#d99468', '#aa6848', '#f0cfaa', '#83513a'];
const HAIR = ['#34251f', '#d2a044', '#713b2b', '#181b1d', '#c9c2a8', '#a75732'];
const ink = '#211c18';

function seeded(id: number, factor: number, length: number) { return Math.abs(Math.floor(id * factor + id * id * 7)) % length; }

export function DwellerAvatar({ id, size = 40, empty = false, className = '' }: { id: number; size?: number; empty?: boolean; className?: string }) {
  if (empty) return <span className="slot-empty" style={{ width: size * .72, height: size }} />;
  const skin = SKIN[seeded(id, 13, SKIN.length)];
  const hair = HAIR[seeded(id, 23, HAIR.length)];
  const bob = seeded(id, 17, 2) === 0;
  return <svg className={`dweller-avatar ${className}`} width={size * .82} height={size} viewBox="0 0 48 58" aria-hidden="true">
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M8 56q0-18 16-18t16 18" fill="#28618a"/><path d="M20 39h8v17h-8z" fill="#efbd37"/>
      <path d="M14 46l10-5 10 5-4 10H18z" fill="#397ba3"/><path d="M24 43v13" stroke="#efbd37"/>
      <ellipse cx="24" cy="23" rx="14" ry="17" fill={skin}/>
      {bob ? <path d="M10 23Q7 7 23 6q17 0 15 19l-4-4-2-7q-8 7-20 5z" fill={hair}/> : <path d="M10 19Q11 5 25 6q12 1 13 12-8-7-14-6-7 1-14 7z" fill={hair}/>}
      <path d="M15 23h5m8 0h5"/><path d="M19 32q5 4 10 0" fill="none" strokeWidth="1.8"/>
      <circle cx="17.5" cy="24" r="1.35" fill={ink} stroke="none"/><circle cx="30.5" cy="24" r="1.35" fill={ink} stroke="none"/>
      <path d="M12 43l-4 6m28-6 4 6" fill="none" stroke="#efbd37" strokeWidth="3"/>
    </g>
  </svg>;
}
export const Dweller = DwellerAvatar;

export function DwellerPortrait({ id, size = 46, className = '' }: { id: number; size?: number; className?: string }) {
  const [available, setAvailable] = useState(true);
  const gender = id % 2 === 0 ? 'm' : 'f';
  if (!available) return <DwellerAvatar id={id} size={size} className={className} />;
  return <img className={`dweller-portrait ${className}`} src={`/assets/dweller_${gender}.png`} style={{ height: size, width: 'auto' }} alt="" onError={() => setAvailable(false)} />;
}

export function SpyAgent({ onClick }: { onClick: () => void }) {
  const [portraitAvailable, setPortraitAvailable] = useState(true);
  return <button className="spy-button" aria-label="Открыть вербовку" onClick={onClick}>
    {portraitAvailable && <img className="spy-photo" src="/assets/agent.png" alt="Агент Федора — шпион в плаще и шляпе" onError={() => setPortraitAvailable(false)} />}
    {!portraitAvailable && <svg className="spy-svg" viewBox="0 0 250 370" role="img" aria-label="Шпион в плаще и шляпе-федоре">
      <defs>
        <linearGradient id="coat" x2="0" y2="1"><stop stopColor="#a8753c"/><stop offset="1" stopColor="#62452e"/></linearGradient>
        <linearGradient id="suit" x2="0" y2="1"><stop stopColor="#3d8ca9"/><stop offset="1" stopColor="#225778"/></linearGradient>
        <filter id="shadow"><feDropShadow dx="3" dy="5" stdDeviation="3" floodColor="#100d0a" floodOpacity=".65"/></filter>
      </defs>
      <g className="spy-breathe" stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" filter="url(#shadow)">
        <path d="M68 174Q33 207 27 335l45 15 53-14 53 14 44-17q-5-118-54-160z" fill="url(#coat)"/>
        <path d="M91 164h72l27 173h-98z" fill="url(#suit)"/>
        <path d="M117 169h25l9 168h-43z" fill="#efbd37"/><path d="M118 196h25m-26 23h26m-26 23h26" stroke="#f8d56b" strokeWidth="3"/>
        <path d="M101 173l-28 54 24 17 25-49m43-22 28 52-21 19-29-44" fill="#966839"/>
        <path d="M74 215l-2 77 17 14 12-68m73-25 7 82-16 14-13-69" fill="#bf8950"/>
        <path d="M82 301l9 25-17 26-34-4q-5-5 6-13l18-16 1-16z" fill="#ddb087"/>
        <path d="M171 299l-3 25 24 20 31-7q5-7-7-13l-21-11-7-17z" fill="#ddb087"/>
        <path d="M48 334l-7 9 38 4 3-10m92-3 4 12 39-8-7-10" fill="#312b29"/>
        <ellipse cx="126" cy="112" rx="52" ry="61" fill="#e9b890"/>
        <path d="M78 110Q75 61 126 57q50 2 51 53l-14-19q-27 4-54-9-8 16-31 28z" fill="#312723"/>
        <path d="M92 111q13-10 25 0m18 0q13-10 25 0" fill="none" strokeWidth="5"/>
        <g className="spy-blink"><ellipse cx="105" cy="116" rx="4" ry="5" fill="#241d18" stroke="none"/><ellipse cx="146" cy="116" rx="4" ry="5" fill="#241d18" stroke="none"/></g>
        <path d="M118 132q8 5 16 0m-10-14-4 16 8 2" fill="none" strokeWidth="3"/>
        <path d="M66 67q59-28 121 1l-8 12q-55-14-106 2z" fill="#45352a"/><path d="M95 64q1-25 32-26 31 1 31 28" fill="#594431"/>
        <path d="M96 74q31-10 64 0" fill="none" stroke="#bd914d" strokeWidth="3"/>
        <path d="M71 213q17 16 39 12l-16 28-22-15m102-29q-16 17-38 13l16 29 22-17" fill="#d0aa70"/>
        <path d="M182 320l19-35 10 5-17 39z" fill="#b3c6bd"/><path d="M201 286l7-13 10 6-7 13z" fill="#d7e2da"/><path d="M198 296l8 4m-15 5 8 4m-13 5 8 4" stroke="#4e706e" strokeWidth="2"/>
      </g>
    </svg>}
  </button>;
}

const names: Record<string, string> = { generator: 'ГЕНЕРАТОРНАЯ', housing: 'ЖИЛОЙ ОТСЕК', diner: 'СТОЛОВАЯ', purifier: 'ОЧИСТИТЕЛЬ ВОДЫ', trading_post: 'ТОРГОВЫЙ ПОСТ' };
export function RoomIcon({ type }: { type: string }) {
  const glyph: Record<string, string> = { generator: '⚡', housing: '⌂', diner: '✦', purifier: '◈', trading_post: '▦' };
  return <span className={`room-icon icon-${type}`}>{glyph[type] ?? '◆'}</span>;
}

function RoomVectorArt({ type }: { type: string }) {
  const bg: Record<string, string> = { generator: '#252d2d', housing: '#403b30', diner: '#413326', purifier: '#23383b', trading_post: '#40372a' };
  return <svg viewBox="0 0 360 150" className={`roomart art-${type}`} preserveAspectRatio="xMidYMid slice" aria-label={names[type] ?? 'Отсек'}>
    <defs>
      <linearGradient id={`wall-${type}`} x2="0" y2="1"><stop stopColor={bg[type] ?? '#333'}/><stop offset="1" stopColor="#171917"/></linearGradient>
      <linearGradient id="steel" x2="0" y2="1"><stop stopColor="#d5bd81"/><stop offset=".45" stopColor="#766347"/><stop offset="1" stopColor="#41372b"/></linearGradient>
      <linearGradient id="water" x2="0" y2="1"><stop stopColor="#73d4df" stopOpacity=".75"/><stop offset="1" stopColor="#167c9a" stopOpacity=".8"/></linearGradient>
    </defs>
    <rect width="360" height="150" fill={`url(#wall-${type})`}/><path d="M0 132H360" stroke="#d7ae52" strokeWidth="3" opacity=".55"/>
    <path d="M0 18H360M20 0v133m320-133v133" stroke="#9e8555" strokeWidth="2" opacity=".26"/>
    {type === 'generator' && <g>
      <rect x="18" y="58" width="42" height="68" rx="4" fill="#746347" stroke="#d4b76f" strokeWidth="4"/><rect x="25" y="70" width="28" height="18" fill="#1d2826"/><path d="M30 79h17m-17 5h9" stroke="#98bc70" strokeWidth="3"/>
      <circle cx="188" cy="79" r="62" fill="#473c2c" stroke="#d4b76f" strokeWidth="8"/><circle cx="188" cy="79" r="48" fill="#ad7827" stroke="#f0ca56" strokeWidth="4"/>
      <g className="turbine"><path d="M188 76Q165 48 176 34q12-14 17 38Q218 52 230 66q9 14-34 21 22 25 8 36-14 9-21-34-21 29-34 17-11-13 29-28-33-16-26-30 8-14 36 28z" fill="#f3c44f" stroke="#70491c" strokeWidth="3"/></g><circle cx="188" cy="79" r="10" fill="#fff0a1"/>
      <rect x="275" y="49" width="58" height="77" rx="5" fill="#544634" stroke="#c6a75c" strokeWidth="4"/><path d="M286 66h37m-37 13h29m-29 13h36" stroke="#dfbd69" strokeWidth="4"/><circle className="power-light" cx="311" cy="39" r="10" fill="#a5ee53"/>
      <path d="M62 113h210" stroke="#d1a644" strokeWidth="5"/>
    </g>}
    {type === 'housing' && <g>
      <rect x="28" y="24" width="128" height="95" fill="#665238" stroke="#d0aa62" strokeWidth="5"/><path d="M32 70h120M42 28v88m98-88v88" stroke="#cfad6b" strokeWidth="5"/>
      <rect x="48" y="39" width="86" height="25" rx="5" fill="#d6c69b"/><rect x="48" y="83" width="86" height="25" rx="5" fill="#d6c69b"/><path d="M54 55h28m-28 44h28" stroke="#638399" strokeWidth="8"/>
      <rect x="198" y="84" width="105" height="34" fill="#714c32" stroke="#d6ac5f" strokeWidth="4"/><path d="M208 84V68h84v16" fill="#553a29" stroke="#d6ac5f" strokeWidth="4"/><path d="M238 84V69" stroke="#d6ac5f" strokeWidth="3"/>
      <path d="M249 29v34m-18-3h37" stroke="#c9a44e" strokeWidth="4"/><path d="M232 59q18-32 37 0z" fill="#f4c95c"/><path className="heart-float" d="M317 39c-12-17-32 0 0 23 32-23 12-40 0-23z" fill="#ef7770" stroke="#f2d5a5" strokeWidth="3"/>
    </g>}
    {type === 'diner' && <g>
      <rect x="22" y="24" width="112" height="42" fill="#292621" stroke="#ba9251" strokeWidth="4"/><path d="M32 42h90M32 55h90" stroke="#8f7044" strokeWidth="3"/><rect x="46" y="31" width="18" height="12" fill="#bf853b"/><rect x="80" y="30" width="30" height="14" fill="#d9bc79"/>
      <rect x="32" y="83" width="292" height="21" rx="4" fill="#a94f31" stroke="#e2b75d" strokeWidth="4"/><path d="M58 104v30m245-30v30" stroke="#d3ad65" strokeWidth="6"/><rect x="222" y="52" width="90" height="31" rx="4" fill="#44413b" stroke="#c6a961" strokeWidth="4"/><circle cx="244" cy="68" r="8" fill="#eabf47"/><circle cx="276" cy="68" r="8" fill="#eabf47"/>
      <path className="steam steam-one" d="M245 50q-12-13 0-22t0-19M274 50q-12-13 0-22t0-19M299 50q-12-13 0-22t0-19" fill="none" stroke="#f5e8c5" strokeWidth="5" opacity=".55"/>
      <rect x="155" y="76" width="44" height="8" fill="#edc964"/><circle cx="167" cy="78" r="4" fill="#fcf0bd"/>
    </g>}
    {type === 'purifier' && <g>
      <rect x="23" y="54" width="45" height="70" rx="5" fill="#665a43" stroke="#d2ae65" strokeWidth="4"/><rect x="32" y="66" width="27" height="21" fill="#2b3936"/><path d="M37 75h17" stroke="#91d2c7" strokeWidth="3"/>
      {[105,181,257].map((x, i) => <g key={x}><rect x={x} y="28" width="51" height="100" rx="18" fill="#b5d4c9" fillOpacity=".28" stroke="#dbd1a8" strokeWidth="5"/><path d={`M${x+5} 80h41v27q0 16-20 16t-21-16z`} fill="url(#water)"/><path d={`M${x+11} 39v29`} stroke="#f1f5df" strokeWidth="5" opacity=".55"/><circle className={`bubble bubble-${i}`} cx={x+26} cy="104" r="4" fill="#d9ffff"/><circle cx={x+25} cy="15" r="8" fill="#a8ef75" stroke="#5b7740" strokeWidth="3"/></g>)}
    </g>}
    {type === 'trading_post' && <g shapeRendering="crispEdges">
      <path d="M25 30h309v16H25z" fill="#a94e31" stroke="#deb557" strokeWidth="4"/><path d="M38 46v48m75-48v48m75-48v48m75-48v48" stroke="#ad8650" strokeWidth="5"/><rect x="25" y="92" width="310" height="27" fill="#815632" stroke="#d4ac58" strokeWidth="4"/>
      <rect x="45" y="56" width="22" height="16" fill="#d3a64b"/><rect x="78" y="52" width="13" height="24" fill="#506b80"/><rect x="126" y="58" width="28" height="17" fill="#c6933e"/><rect x="215" y="53" width="16" height="22" fill="#bb4539"/><rect x="263" y="56" width="34" height="18" fill="#d7c18a"/>
      <path d="M169 79h6V64h5v-7h6v7h5v15h6v7h-28z" fill="#c7c9bd"/><rect x="245" y="96" width="31" height="20" fill="#b38146"/><path d="M251 96v20m18-20v20m-18-11h18" stroke="#553a25" strokeWidth="3"/><circle cx="307" cy="106" r="9" fill="#f5c846" stroke="#a77124" strokeWidth="3"/>
    </g>}
  </svg>;
}

export function RoomArt({ type }: { type: string }) {
  const [extension, setExtension] = useState<'jpg' | 'jpeg' | null>('jpg');
  const [photoReady, setPhotoReady] = useState(false);
  const key = type === 'trading_post' ? 'trading_post' : type;
  const source = extension ? `/assets/${key}.${extension}` : null;
  return <div className={`roomart asset-roomart ${photoReady ? 'photo-ready' : ''}`}>
    {!photoReady && <RoomVectorArt type={type} />}
    {source && <img className="room-photo" src={source} alt="" onLoad={() => setPhotoReady(true)} onError={() => { setPhotoReady(false); setExtension((current) => current === 'jpg' ? 'jpeg' : null); }} />}
    <span className={`room-ambience ambience-${type}`} aria-hidden="true" />
    {type === 'purifier' && <span className="asset-bubbles" aria-hidden="true"><i/><i/><i/><i/></span>}
    {type === 'diner' && <span className="asset-steam" aria-hidden="true"><i/><i/><i/></span>}
  </div>;
}

export function VaultDoor() {
  return <svg viewBox="0 0 80 80" width="48" height="48" aria-hidden="true"><g fill="none" stroke="#d5b45f" strokeWidth="4"><circle cx="40" cy="40" r="34" fill="#555347"/><circle cx="40" cy="40" r="23"/><circle cx="40" cy="40" r="8" fill="#d5b45f"/><path d="M40 6v13m0 42v13M6 40h13m42 0h13M16 16l10 10m28 28 10 10M64 16 54 26M26 54 16 64"/></g></svg>;
}

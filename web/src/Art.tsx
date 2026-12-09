// Рисованная часть: жители и интерьеры отсеков (векторный мультяшный стиль, толстый контур)
const INK = '#1b1b1b';
const SKIN = ['#f6c9a0', '#e0a77a', '#b97a52', '#8a5535'];
const HAIR = ['#3b2a1a', '#d9a441', '#9b3b1e', '#222', '#c9c9c9'];

export function Dweller({ id, size = 40, empty = false }: { id: number; size?: number; empty?: boolean }) {
  if (empty) return <span className="slot-empty" style={{ width: size * 0.8, height: size }} />;
  const skin = SKIN[id % SKIN.length];
  const hair = HAIR[(id * 7) % HAIR.length];
  return (
    <svg width={size * 0.83} height={size} viewBox="0 0 40 48" aria-hidden>
      <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        <rect x="7" y="25" width="26" height="21" rx="7" fill="#2b6cb0" />
        <rect x="18" y="25" width="4" height="21" fill="#f2c230" />
        <circle cx="20" cy="15" r="11" fill={skin} />
        <path d="M9.5 13 Q10 3 20 3.5 Q30 3 30.5 13 Q25 8 20 9 Q14 8 9.5 13Z" fill={hair} />
        <path d="M15 20 Q20 24 25 20" fill="none" />
      </g>
      <circle cx="16" cy="14.5" r="1.6" fill={INK} />
      <circle cx="24" cy="14.5" r="1.6" fill={INK} />
    </svg>
  );
}

const sw = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

export function RoomArt({ type }: { type: string }) {
  const bg: Record<string, string> = {
    housing: '#7fb7c9', generator: '#f2c230', purifier: '#5fb3e8', diner: '#e8845a', trading_post: '#9bc36a',
  };
  return (
    <svg viewBox="0 0 120 60" className="roomart" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="120" height="60" fill={bg[type] ?? '#ccc'} />
      <rect y="48" width="120" height="12" fill="#00000026" />
      <g {...sw}>
        {type === 'housing' && (<>
          <rect x="14" y="14" width="40" height="10" rx="3" fill="#f6ecd0" />
          <rect x="14" y="32" width="40" height="10" rx="3" fill="#f6ecd0" />
          <path d="M14 14V46M54 14V46" fill="none" />
          <rect x="72" y="22" width="30" height="24" rx="3" fill="#d9482b" />
          <circle cx="87" cy="34" r="5" fill="#f2c230" />
        </>)}
        {type === 'generator' && (<>
          <rect x="22" y="12" width="76" height="36" rx="5" fill="#9aa5ad" />
          <circle cx="42" cy="30" r="10" fill="#f6ecd0" />
          <path d="M42 30l5-6" fill="none" />
          <path d="M72 18l-8 14h7l-4 12 12-16h-8l5-10z" fill="#f2c230" />
        </>)}
        {type === 'purifier' && (<>
          <rect x="34" y="8" width="52" height="42" rx="10" fill="#f6ecd0" />
          <path d="M34 30q9-6 17 0t17 0 18 0" fill="none" stroke="#2b6cb0" />
          <rect x="34" y="30" width="52" height="20" rx="8" fill="#5fb3e8" opacity=".55" stroke="none" />
          <path d="M100 38c-3 4-3 8 0 8s3-4 0-8z" fill="#5fb3e8" />
          <path d="M20 42c-3 4-3 8 0 8s3-4 0-8z" fill="#5fb3e8" />
        </>)}
        {type === 'diner' && (<>
          <rect x="10" y="30" width="100" height="14" rx="3" fill="#f6ecd0" />
          <circle cx="30" cy="52" r="5" fill="#d9482b" />
          <circle cx="60" cy="52" r="5" fill="#d9482b" />
          <circle cx="90" cy="52" r="5" fill="#d9482b" />
          <ellipse cx="45" cy="26" rx="12" ry="4" fill="#fff" />
          <path d="M80 28v-12h10v12z" fill="#e08a1e" />
        </>)}
        {type === 'trading_post' && (<>
          <path d="M12 12h96l-8 16H20z" fill="#d9482b" />
          <path d="M36 12l-4 16M60 12v16M84 12l4 16" fill="none" stroke="#f6ecd0" />
          <rect x="20" y="34" width="80" height="14" rx="3" fill="#8a5a2b" />
          <circle cx="60" cy="41" r="4" fill="#f2c230" />
        </>)}
      </g>
    </svg>
  );
}

export function VaultDoor() {
  return (
    <svg viewBox="0 0 80 80" width="64" height="64" aria-hidden>
      <g {...sw}>
        <circle cx="40" cy="40" r="34" fill="#9aa5ad" />
        <circle cx="40" cy="40" r="22" fill="#5d6770" />
        <path d="M40 6v14M40 60v14M6 40h14M60 40h14M16 16l10 10M54 54l10 10M64 16L54 26M26 54L16 64" fill="none" strokeWidth="5" />
        <circle cx="40" cy="40" r="9" fill="#f2c230" />
      </g>
    </svg>
  );
}

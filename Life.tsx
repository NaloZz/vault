// Свои персонажи и эффекты отсеков.
const SHIRT = ['#e0662f', '#3f9b77', '#b8453a', '#7a68b5'];
const HAIR = ['#2b1a10', '#7a3f1d', '#d8d2c4', '#141414'];

export function Dweller({ id, size = 44 }: { id: number; size?: number }) {
  return <svg width={size * 0.6} height={size} viewBox="0 0 24 40" stroke="#160d07" strokeWidth="1.5" aria-hidden="true">
    <path className="leg" d="M9 29h4v10H8z" fill="#3a3029" /><path className="leg" d="M12 29h4l1 10h-5z" fill="#3a3029" />
    <rect x="6" y="17" width="12" height="14" rx="4" fill={SHIRT[id % 4]} />
    <circle cx="12" cy="10" r="8" fill="#f0bd8c" />
    <path d="M4 10Q4 1 12 2t8 8q-8-6-16 0z" fill={HAIR[(id * 3) % 4]} />
    <path d="M9 11v1m6-1v1m-6 3q3 2 6 0" fill="none" />
  </svg>;
}

export function Mole() {
  return <svg width="38" height="38" viewBox="0 0 40 40" stroke="#160d07" strokeWidth="2" role="button" aria-label="Крот Штырь">
    <path d="M6 40V22Q6 8 20 8t14 14v18z" fill="#6d4c3d" />
    <path d="M7 16Q8 3 20 3t13 13z" fill="#f2b92f" /><circle cx="20" cy="9" r="3" fill="#fff6c2" />
    <path d="M13 21h2m10 0h2" strokeWidth="4" strokeLinecap="round" />
    <ellipse cx="20" cy="28" rx="6" ry="4" fill="#f29a9a" /><path d="M17 33v4h6v-4" fill="#fff" />
  </svg>;
}

export function Fx({ type, active }: { type: string; active: boolean }) {
  return active ? <span className={`fx fx-${type}`}>{type !== 'generator' && <><i /><i /><i /></>}</span> : null;
}

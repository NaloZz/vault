import type React from 'react';
import sprites from './sprites.json';

const PALETTE: Record<string, string> = {
  k: '#1b1b1b', y: '#f2c230', o: '#e08a1e', r: '#d9482b', g: '#9aa5ad', G: '#5d6770',
  b: '#2b6cb0', B: '#5fb3e8', w: '#ffffff', n: '#8a5a2b', l: '#4caf50', d: '#3a3a3a',
};

export type SpriteName = keyof typeof sprites;

export function Sprite({ name, scale = 3 }: { name: SpriteName; scale?: number }) {
  const rows = sprites[name] as string[];
  const w = Math.max(...rows.map((r) => r.length));
  const rects: React.ReactElement[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let e = x;
      while (e < row.length && row[e] === ch) e++;
      if (PALETTE[ch]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={e - x} height={1} fill={PALETTE[ch]} />);
      x = e;
    }
  });
  return (
    <svg
      className="sprite" width={w * scale} height={rows.length * scale}
      viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden
    >
      {rects}
    </svg>
  );
}

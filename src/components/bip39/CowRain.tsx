import iconCow1 from '../../assets/bitpolito/icon-cow-1.svg';
import iconCow2 from '../../assets/bitpolito/icon-cow-2.svg';
import cowIconBlue from '../../assets/bitpolito/cow-icon-blue.svg';
import type { CSSProperties } from 'react';

interface CowDrop {
  id: number;
  src: string;
  leftPct: number;
  sizePx: number;
  delaySec: number;
  durationSec: number;
  driftPx: number;
  rotStartDeg: number;
  rotEndDeg: number;
}

const COW_SPRITES = [iconCow1, iconCow2, cowIconBlue];
const COW_COUNT = 54;

const COW_DROPS: CowDrop[] = Array.from({ length: COW_COUNT }, (_, idx) => {
  // Deterministic spread across the viewport so no randomness runs during render.
  const leftPct = 2 + ((idx * 37 + (idx % 5) * 11) % 93);
  const sizePx = 34 + ((idx * 13) % 30);
  const delaySec = Number(((idx * 0.055) % 2.9).toFixed(2));
  const durationSec = Number((1.95 + ((idx * 17) % 10) * 0.09).toFixed(2));
  const driftPx = ((idx % 2 === 0 ? 1 : -1) * (10 + ((idx * 19) % 28)));
  const rotStartDeg = ((idx % 2 === 0 ? -1 : 1) * (6 + (idx % 12)));
  const rotEndDeg = -rotStartDeg + (idx % 2 === 0 ? 8 : -8);

  return {
    id: idx,
    src: COW_SPRITES[idx % COW_SPRITES.length],
    leftPct,
    sizePx,
    delaySec,
    durationSec,
    driftPx,
    rotStartDeg,
    rotEndDeg,
  };
});

/**
 * Full-screen non-interactive pixel-art cow rain overlay triggered by the "cow" passphrase easter egg.
 */
export default function CowRain() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
      style={{ animation: 'cow-rain-fade 5s linear forwards' }}
    >
      {COW_DROPS.map((cow) => {
        const style: CSSProperties & Record<`--${string}`, string> = {
          left: `${cow.leftPct}%`,
          top: 0,
          width: `${cow.sizePx}px`,
          height: 'auto',
          imageRendering: 'pixelated',
          animation: `cow-fall ${cow.durationSec}s linear ${cow.delaySec}s both`,
          '--cow-drift': `${cow.driftPx}px`,
          '--cow-rot-start': `${cow.rotStartDeg}deg`,
          '--cow-rot-end': `${cow.rotEndDeg}deg`,
        };
        return (
          <img
            key={cow.id}
            src={cow.src}
            alt=""
            className="absolute select-none dark:brightness-0 dark:invert"
            style={style}
          />
        );
      })}
    </div>
  );
}

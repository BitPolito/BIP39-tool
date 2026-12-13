import type { Language } from '../../App';
import { computeBitBalance, type BitBalanceStatus } from '../../utils/entropyUtils';

interface BitBalanceBarProps {
  bits: string;
  lang?: Language;
}

const CONTENT = {
  it: {
    title: 'Bilanciamento bit (0 vs 1)',
    bitsLabel: (count: number) => `${count} bit`,
    zerosLabel: 'Bit 0',
    onesLabel: 'Bit 1',
    targetMidpoint: 'Obiettivo 50/50',
    status: {
      empty: 'Nessun bit',
      balanced: '✓ Bilanciato (~50/50)',
      moderate: '⚠ Leggero sbilanciamento',
      skewed: '⚠ Sbilanciato',
    },
  },
  en: {
    title: 'Bit Balance (0s vs 1s)',
    bitsLabel: (count: number) => `${count} bits`,
    zerosLabel: '0s',
    onesLabel: '1s',
    targetMidpoint: '50/50 ideal',
    status: {
      empty: 'No bits yet',
      balanced: '✓ Balanced (~50/50)',
      moderate: '⚠ Slight skew',
      skewed: '⚠ Skewed',
    },
  },
};

const STATUS_BADGE_CLASSES: Record<BitBalanceStatus, string> = {
  empty: 'bg-bitpolito/10 dark:bg-white/10 text-bitpolito/70 dark:text-white/70',
  balanced: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  moderate: 'bg-amber-500/20 text-amber-800 dark:text-amber-200',
  skewed: 'bg-red-500/15 text-red-700 dark:text-red-300',
};

/**
 * Uniform 0s vs 1s count, percentage, and balance indicator for any binary entropy stream.
 */
export default function BitBalanceBar({ bits, lang = 'en' }: BitBalanceBarProps) {
  const t = CONTENT[lang];
  const stats = computeBitBalance(bits);

  return (
    <div className="p-3.5 rounded-xl bg-bitpolito/5 dark:bg-white/5 border border-bitpolito/15 dark:border-white/15 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-bold text-bitpolito dark:text-white">{t.title}</span>
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/60 dark:bg-black/20 text-bitpolito/80 dark:text-white/80">
            {t.bitsLabel(stats.total)}
          </span>
        </div>
        <span
          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS_BADGE_CLASSES[stats.status]}`}
        >
          {t.status[stats.status]}
        </span>
      </div>

      {/* Split percentage bar with 50% center marker */}
      <div className="relative h-2.5 w-full rounded-full bg-bitpolito/15 dark:bg-white/15 overflow-hidden flex">
        {stats.total > 0 && (
          <>
            <div
              className="h-full bg-bitpolito dark:bg-sky-400 transition-all duration-300"
              style={{ width: `${stats.zerosPercent}%` }}
            />
            <div
              className="h-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-300"
              style={{ width: `${stats.onesPercent}%` }}
            />
          </>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/80 dark:bg-black/50"
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-bitpolito dark:bg-sky-400 shrink-0" />
          <span className="text-bitpolito/75 dark:text-white/75">{t.zerosLabel}:</span>
          <span className="font-mono font-bold text-bitpolito dark:text-white">{stats.zeros}</span>
          <span className="font-mono text-bitpolito/70 dark:text-white/70">
            ({stats.zerosPercent.toFixed(1)}%)
          </span>
        </div>

        <span className="hidden sm:inline text-[11px] text-bitpolito/55 dark:text-white/55">
          {t.targetMidpoint}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
          <span className="text-bitpolito/75 dark:text-white/75">{t.onesLabel}:</span>
          <span className="font-mono font-bold text-bitpolito dark:text-white">{stats.ones}</span>
          <span className="font-mono text-bitpolito/70 dark:text-white/70">
            ({stats.onesPercent.toFixed(1)}%)
          </span>
        </div>
      </div>
    </div>
  );
}

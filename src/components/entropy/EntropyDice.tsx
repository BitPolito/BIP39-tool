import { useState, useEffect, useRef } from 'react';
import type { Language } from '../../App';
import {
  extractEntropyFromDice,
  generateSampleDiceRolls,
  type DiceExtractionMethod,
} from '../../utils/entropyUtils';
import { useEditHistory } from '../../utils/useEditHistory';
import BitBalanceBar from './BitBalanceBar';

interface EntropyDiceProps {
  lang?: Language;
  targetBits: number;
  onBitsGenerated: (bits: string, sourceInfo: string) => void;
}

const CONTENT = {
  it: {
    title: '2. Dadi a 6 Facce (Lanci D6)',
    desc: 'Annota i risultati del lancio di un dado fisico a 6 facce (D6).',
    rawInputLabel: 'Annota la sequenza dei lanci del dado (cifre da 1 a 6):',
    inputPlaceholder: 'Es.: 164235612453...',
    methodLabel: 'Metodo di estrazione dell’entropia (Il problema dei bit del D6):',
    methodSha256Title: 'Hash SHA-256',
    methodStandardBadge: 'Standard',
    methodSha256Desc:
      'Ogni lancio di un D6 contiene log₂(6) ≈ 2,585 bit di entropia. Bastano ~50 lanci per 128 bit, o ~100 lanci per 256 bit. L’hashing SHA-256 distribuisce uniformemente l’entropia su 256 bit.',
    methodSha256RollsNeeded: (rolls: number) => `~${rolls} lanci necessari`,
    methodModulo2Title: 'Modulo 2 (Pari/Dispari)',
    methodModulo2Desc:
      'Lanci dispari (1, 3, 5) = 0, lanci pari (2, 4, 6) = 1. Ogni lancio produce esattamente 1 bit (necessari 128 o 256 lanci).',
    methodModulo2RollsNeeded: (rolls: number) => `${rolls} lanci necessari`,
    methodRejectionTitle: 'Campionamento per Rigetto',
    methodRejectionDesc:
      'Un dado a 6 facce non è una potenza di 2. Mappando 1=00, 2=01, 3=10, 4=11 e SCARTANDO i lanci 5 e 6, il bias matematico viene eliminato con un’efficienza del 66,7%.',
    methodRejectionRollsNeeded: (rolls: number) => `~${rolls} lanci necessari`,
    btnClear: 'Cancella',
    btnUndo: 'Annulla',
    btnSample: 'Carica Esempio',
    statsRolls: 'Lanci inseriti',
    statsBits: 'Bit di entropia forniti',
    statsRawEntropy: 'Entropia fisica stimata',
    discardedRolls: 'Lanci scartati (5 e 6)',
    hashPreview: 'Hash SHA-256 dei lanci:',
    sha256ThresholdNotice: (rollsNeeded: number, bits: number) =>
      `Servono almeno ${rollsNeeded} lanci (~${bits} bit di entropia fisica) prima che SHA-256 sblocchi i bit di entropia e la frase seed.`,
    statusLabel: 'Stato:',
    statusTargetReached: 'Target raggiunto',
    statusCollecting: 'Raccolta lanci',
    sampleWarningTitle: 'Avviso Dati di Esempio — Non Usare per Fondi Reali:',
    sampleWarningText:
      'Questi lanci sono stati generati nel browser con crypto.getRandomValues() solo a scopo di test e dimostrazione. Per portafogli reali, cancella questo campo e lancia dadi fisici offline.',
    biasAdviceTitle: 'Rilevamento del bias dei dadi:',
    biasAdviceText:
      'I normali dadi da gioco con puntini incisi possono presentare un bias fisico (la faccia 6 è più leggera della faccia 1). Usa dadi di precisione da casinò o registra almeno 50-100 lanci combinati con SHA-256.',
    sourceInfo: (method: string, rolls: number, bits: number) =>
      `Dadi (${method}: ${rolls} lanci -> ${bits} bit)`,
  },
  en: {
    title: '2. Six-Sided Dice (D6 Rolls)',
    desc: 'Write down the results of rolling a physical 6-sided die (D6).',
    rawInputLabel: 'Write down your dice roll sequence (digits 1 to 6):',
    inputPlaceholder: 'E.g.: 164235612453...',
    methodLabel: 'Entropy Extraction Method (The D6 Bits Problem):',
    methodSha256Title: 'SHA-256 Hash',
    methodStandardBadge: 'Standard',
    methodSha256Desc:
      'Each D6 roll contains log₂(6) ≈ 2.585 bits of entropy. Only ~50 rolls are needed for 128 bits, or ~100 rolls for 256 bits. SHA-256 hashing uniformly distributes the entropy across 256 bits.',
    methodSha256RollsNeeded: (rolls: number) => `~${rolls} rolls needed`,
    methodModulo2Title: 'Modulo 2 (Even/Odd)',
    methodModulo2Desc:
      'Odd rolls (1, 3, 5) = 0, Even rolls (2, 4, 6) = 1. Each roll produces exactly 1 bit (128 or 256 rolls needed).',
    methodModulo2RollsNeeded: (rolls: number) => `${rolls} rolls needed`,
    methodRejectionTitle: 'Rejection Sampling',
    methodRejectionDesc:
      'A 6-sided die is not a power of 2. By mapping 1=00, 2=01, 3=10, 4=11 and DISCARDING rolls 5 & 6, mathematical bias is eliminated with 66.7% efficiency.',
    methodRejectionRollsNeeded: (rolls: number) => `~${rolls} rolls needed`,
    btnClear: 'Clear',
    btnUndo: 'Undo',
    btnSample: 'Load Sample',
    statsRolls: 'Rolls entered',
    statsBits: 'Entropy bits provided',
    statsRawEntropy: 'Estimated physical entropy',
    discardedRolls: 'Discarded rolls (5 & 6)',
    hashPreview: 'SHA-256 hash of rolls:',
    sha256ThresholdNotice: (rollsNeeded: number, bits: number) =>
      `Collect at least ${rollsNeeded} rolls (${bits} bits of physical entropy) before SHA-256 unlocks the entropy stream and seed phrase.`,
    statusLabel: 'Status:',
    statusTargetReached: 'Target reached',
    statusCollecting: 'Collecting rolls',
    sampleWarningTitle: 'Sample Data Warning — Do Not Use for Real Funds:',
    sampleWarningText:
      'These rolls were generated in-browser via crypto.getRandomValues() for testing and demonstration only. For real funds, clear this input and roll physical dice offline.',
    biasAdviceTitle: 'Detecting dice bias:',
    biasAdviceText:
      'Standard hobby dice with drilled pips can have physical bias (face 6 is lighter than face 1). Use precision casino dice or record at least 50-100 rolls combined with SHA-256.',
    sourceInfo: (method: string, rolls: number, bits: number) =>
      `Dice (${method}: ${rolls} rolls -> ${bits} bits)`,
  },
};

const QUICK_DICE = [
  { val: '1', symbol: '⚀' },
  { val: '2', symbol: '⚁' },
  { val: '3', symbol: '⚂' },
  { val: '4', symbol: '⚃' },
  { val: '5', symbol: '⚄' },
  { val: '6', symbol: '⚅' },
];

interface DiceSnapshot {
  rawRolls: string;
  usedSample: boolean;
}

const isSameDiceSnapshot = (a: DiceSnapshot, b: DiceSnapshot) =>
  a.rawRolls === b.rawRolls && a.usedSample === b.usedSample;

export default function EntropyDice({
  lang = 'en',
  targetBits,
  onBitsGenerated,
}: EntropyDiceProps) {
  const t = CONTENT[lang];
  const {
    current: diceState,
    canUndo,
    push: pushHistory,
    undo: undoHistory,
  } = useEditHistory<DiceSnapshot>({ rawRolls: '', usedSample: false }, isSameDiceSnapshot);
  const { rawRolls, usedSample } = diceState;
  const [method, setMethod] = useState<DiceExtractionMethod>('sha256');

  const extraction = extractEntropyFromDice(rawRolls, method, targetBits);
  const prevTargetBitsRef = useRef<number>(targetBits);

  useEffect(() => {
    if (prevTargetBitsRef.current === targetBits) return;
    prevTargetBitsRef.current = targetBits;
    if (!rawRolls) return;
    const info = t.sourceInfo(method.toUpperCase(), extraction.rollCount, extraction.bits.length);
    onBitsGenerated(extraction.bits, info);
  }, [targetBits, rawRolls, method, extraction.rollCount, extraction.bits, t, onBitsGenerated]);

  const syncParent = (rolls: string, selectedMethod: DiceExtractionMethod) => {
    const result = extractEntropyFromDice(rolls, selectedMethod, targetBits);
    const info = t.sourceInfo(selectedMethod.toUpperCase(), result.rollCount, result.bits.length);
    onBitsGenerated(result.bits, info);
  };

  const commitRolls = (rolls: string, nextUsedSample: boolean) => {
    pushHistory({ rawRolls: rolls, usedSample: rolls ? nextUsedSample : false });
    syncParent(rolls, method);
  };

  const requiredShaRolls = Math.ceil(targetBits / Math.log2(6));
  const progressBits =
    method === 'sha256'
      ? Math.min(targetBits, Math.floor(extraction.estimatedRawEntropy))
      : extraction.bits.length;
  const progressPercent = Math.min(
    100,
    ((method === 'sha256' ? extraction.estimatedRawEntropy : extraction.bits.length) /
      targetBits) *
      100
  );
  const isTargetReached = extraction.bits.length >= targetBits;

  const trimRollsToTarget = (rolls: string): string => {
    if (method === 'sha256') return rolls.slice(0, requiredShaRolls);
    if (method === 'modulo2') return rolls.slice(0, targetBits);
    let keptBits = 0;
    let endIdx = 0;
    for (let i = 0; i < rolls.length; i++) {
      endIdx = i + 1;
      if (rolls[i] >= '1' && rolls[i] <= '4') {
        keptBits += 2;
        if (keptBits >= targetBits) break;
      }
    }
    return rolls.slice(0, endIdx);
  };

  const addRoll = (val: string) => {
    if (isTargetReached) return;
    commitRolls(rawRolls + val, usedSample);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const cleaned = e.target.value.replace(/[^1-6]/g, '');
    if (isTargetReached && cleaned.length > rawRolls.length) return;
    const next = trimRollsToTarget(cleaned);
    commitRolls(next, usedSample);
  };

  const handleMethodChange = (newMethod: DiceExtractionMethod) => {
    setMethod(newMethod);
    syncParent(rawRolls, newMethod);
  };

  const handleUndo = () => {
    const prev = undoHistory();
    if (prev !== null) {
      syncParent(prev.rawRolls, method);
    }
  };

  const handleClear = () => {
    commitRolls('', false);
  };

  const handleLoadSample = () => {
    if (isTargetReached) return;
    let batch = '';
    if (method === 'sha256') {
      const remaining = requiredShaRolls - extraction.rollCount;
      batch = generateSampleDiceRolls(remaining);
    } else if (method === 'modulo2') {
      const remaining = targetBits - extraction.rollCount;
      batch = generateSampleDiceRolls(remaining);
    } else {
      let keptBits = extraction.bits.length;
      let guard = 0;
      while (keptBits < targetBits && guard < 100) {
        guard++;
        const chunk = generateSampleDiceRolls(64);
        for (const r of chunk) {
          batch += r;
          if (r >= '1' && r <= '4') {
            keptBits += 2;
            if (keptBits >= targetBits) break;
          }
        }
      }
    }
    commitRolls(rawRolls + batch, true);
  };

  return (
    <div className="space-y-5">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-bitpolito/5 dark:bg-white/5 border border-bitpolito/15 dark:border-white/20">
        <div>
          <h3 className="text-base font-bold text-bitpolito dark:text-white flex items-center gap-2">
            <span>🎲</span>
            <span>{t.title}</span>
          </h3>
          <p className="text-xs sm:text-sm text-bitpolito/80 dark:text-white/80 mt-0.5">
            {t.desc}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs font-semibold text-bitpolito/70 dark:text-white/70">
            {t.statsBits}:{' '}
            <span className="text-sm font-bold text-bitpolito dark:text-white font-mono">
              {progressBits} / {targetBits}
            </span>
          </div>
          <div className="w-32 h-2 bg-bitpolito/20 dark:bg-white/20 rounded-full mt-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isTargetReached ? 'bg-emerald-500' : 'bg-bitpolito dark:bg-white'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Extraction Method Selector (The D6 Bits Problem) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-white/5 border-2 border-bitpolito/25 dark:border-white/25">
        <label className="text-xs font-bold uppercase tracking-wider text-bitpolito dark:text-white block mb-3">
          {t.methodLabel}
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Method 1: SHA256 */}
          <button
            type="button"
            onClick={() => handleMethodChange('sha256')}
            className={`p-3.5 rounded-xl text-left border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between ${
              method === 'sha256'
                ? 'bg-bitpolito text-white border-bitpolito dark:bg-white dark:text-bitpolito dark:border-white shadow-md'
                : 'bg-white dark:bg-white/5 border-bitpolito/20 dark:border-white/20 text-bitpolito dark:text-white hover:border-bitpolito/60 dark:hover:border-white/60'
            }`}
          >
            <div>
              <div className="font-bold text-xs sm:text-sm flex items-center justify-between gap-2">
                <span>{t.methodSha256Title}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                    method === 'sha256'
                      ? 'bg-amber-300 text-amber-950 dark:bg-amber-100 dark:text-amber-950'
                      : 'bg-amber-500/20 text-amber-900 dark:bg-amber-400/25 dark:text-amber-200'
                  }`}
                >
                  {t.methodStandardBadge}
                </span>
              </div>
              <p
                className={`text-[11px] leading-relaxed mt-2 ${
                  method === 'sha256' ? 'opacity-90' : 'opacity-70'
                }`}
              >
                {t.methodSha256Desc}
              </p>
            </div>
            <div className="text-[11px] font-mono mt-3 font-semibold">
              {t.methodSha256RollsNeeded(Math.ceil(targetBits / Math.log2(6)))}
            </div>
          </button>

          {/* Method 2: Modulo 2 */}
          <button
            type="button"
            onClick={() => handleMethodChange('modulo2')}
            className={`p-3.5 rounded-xl text-left border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between ${
              method === 'modulo2'
                ? 'bg-bitpolito text-white border-bitpolito dark:bg-white dark:text-bitpolito dark:border-white shadow-md'
                : 'bg-white dark:bg-white/5 border-bitpolito/20 dark:border-white/20 text-bitpolito dark:text-white hover:border-bitpolito/60 dark:hover:border-white/60'
            }`}
          >
            <div>
              <div className="font-bold text-xs sm:text-sm">{t.methodModulo2Title}</div>
              <p
                className={`text-[11px] leading-relaxed mt-2 ${
                  method === 'modulo2' ? 'opacity-90' : 'opacity-70'
                }`}
              >
                {t.methodModulo2Desc}
              </p>
            </div>
            <div className="text-[11px] font-mono mt-3 font-semibold">
              {t.methodModulo2RollsNeeded(targetBits)}
            </div>
          </button>

          {/* Method 3: Rejection Sampling */}
          <button
            type="button"
            onClick={() => handleMethodChange('rejection')}
            className={`p-3.5 rounded-xl text-left border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between ${
              method === 'rejection'
                ? 'bg-bitpolito text-white border-bitpolito dark:bg-white dark:text-bitpolito dark:border-white shadow-md'
                : 'bg-white dark:bg-white/5 border-bitpolito/20 dark:border-white/20 text-bitpolito dark:text-white hover:border-bitpolito/60 dark:hover:border-white/60'
            }`}
          >
            <div>
              <div className="font-bold text-xs sm:text-sm">{t.methodRejectionTitle}</div>
              <p
                className={`text-[11px] leading-relaxed mt-2 ${
                  method === 'rejection' ? 'opacity-90' : 'opacity-70'
                }`}
              >
                {t.methodRejectionDesc}
              </p>
            </div>
            <div className="text-[11px] font-mono mt-3 font-semibold">
              {t.methodRejectionRollsNeeded(Math.ceil((targetBits / 2) * 1.5))}
            </div>
          </button>
        </div>
      </div>

      {/* Main Textarea for writing down dice rolls */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label className="text-xs font-bold uppercase tracking-wider text-bitpolito dark:text-white">
            {t.rawInputLabel}
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="text-xs px-2.5 py-1 rounded-lg border border-bitpolito/20 dark:border-white/20 hover:bg-bitpolito/10 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              {t.btnUndo}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={rawRolls.length === 0}
              className="text-xs px-2.5 py-1 rounded-lg border border-red-400/50 text-red-600 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer"
            >
              {t.btnClear}
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              disabled={isTargetReached}
              className="text-xs px-2.5 py-1 rounded-lg border border-bitpolito/20 dark:border-white/20 hover:bg-bitpolito/10 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              {t.btnSample}
            </button>
          </div>
        </div>

        <textarea
          rows={3}
          value={rawRolls}
          onChange={handleInputChange}
          placeholder={t.inputPlaceholder}
          className="w-full font-mono text-sm p-3.5 rounded-xl bg-white dark:bg-white/5 border-2 border-bitpolito/30 dark:border-white/30 focus:border-bitpolito dark:focus:border-white focus:outline-none transition-colors duration-150 text-bitpolito dark:text-white break-all tracking-wider resize-y"
        />

        {/* Quick-tap dice buttons (visible on all screen sizes) */}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {QUICK_DICE.map((d) => (
            <button
              key={d.val}
              type="button"
              onClick={() => addRoll(d.val)}
              disabled={isTargetReached}
              aria-label={`Roll ${d.val}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-mono font-bold text-xs bg-bitpolito/5 dark:bg-white/10 border border-bitpolito/20 dark:border-white/20 hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <span className="text-sm leading-none">{d.symbol}</span>
              <span>{d.val}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs">
          <div className="p-2 rounded-lg bg-bitpolito/5 dark:bg-white/5">
            <span className="text-bitpolito/70 dark:text-white/70 block">{t.statsRolls}:</span>
            <span className="font-mono font-bold text-sm">{extraction.rollCount}</span>
          </div>
          <div className="p-2 rounded-lg bg-bitpolito/5 dark:bg-white/5">
            <span className="text-bitpolito/70 dark:text-white/70 block">{t.statsRawEntropy}:</span>
            <span className="font-mono font-bold text-sm">
              {extraction.estimatedRawEntropy.toFixed(1)} bits
            </span>
          </div>
          <div className="p-2 rounded-lg bg-bitpolito/5 dark:bg-white/5">
            <span className="text-bitpolito/70 dark:text-white/70 block">{t.statsBits}:</span>
            <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
              {progressBits} / {targetBits}
            </span>
          </div>
          {method === 'rejection' ? (
            <div className="p-2 rounded-lg bg-bitpolito/5 dark:bg-white/5">
              <span className="text-bitpolito/70 dark:text-white/70 block">{t.discardedRolls}:</span>
              <span className="font-mono font-bold text-sm text-amber-500">
                {extraction.discardedRolls}
              </span>
            </div>
          ) : (
            <div className="p-2 rounded-lg bg-bitpolito/5 dark:bg-white/5">
              <span className="text-bitpolito/70 dark:text-white/70 block">{t.statusLabel}</span>
              <span className="font-mono font-bold text-sm">
                {isTargetReached ? t.statusTargetReached : t.statusCollecting}
              </span>
            </div>
          )}
        </div>

        {method === 'sha256' && extraction.rollCount > 0 && !isTargetReached && (
          <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs">
            ⏳ {t.sha256ThresholdNotice(requiredShaRolls, targetBits)}
          </div>
        )}

        {method === 'sha256' && extraction.sha256Hex && (
          <div className="mt-3 p-3 rounded-xl bg-bitpolito/5 dark:bg-white/5 border border-bitpolito/15 dark:border-white/15 text-xs">
            <span className="font-bold block text-bitpolito dark:text-white mb-1">
              {t.hashPreview}
            </span>
            <span className="font-mono break-all text-[11px] opacity-80">
              {extraction.sha256Hex}
            </span>
          </div>
        )}
      </div>

      {/* Safety warning when sample RNG data is loaded */}
      {usedSample && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-500/15 border-2 border-red-500/40 text-red-900 dark:text-red-200 text-xs flex items-start gap-2.5"
        >
          <span className="text-base shrink-0">⚠️</span>
          <div>
            <span className="font-bold">{t.sampleWarningTitle} </span>
            <span>{t.sampleWarningText}</span>
          </div>
        </div>
      )}

      {/* Resulting Bit Balance */}
      <BitBalanceBar bits={extraction.bits} lang={lang} />

      {/* Bias Advice */}
      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-bitpolito/5 dark:bg-white/5 border border-bitpolito/20 dark:border-white/20 text-xs">
        <span className="text-base shrink-0">🎲</span>
        <div>
          <span className="font-bold text-bitpolito dark:text-white">{t.biasAdviceTitle} </span>
          <span className="text-bitpolito/80 dark:text-white/80">{t.biasAdviceText}</span>
        </div>
      </div>
    </div>
  );
}

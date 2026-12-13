import { useState, useEffect, useRef } from 'react';
import type { Language } from '../../App';
import {
  vonNeumannExtractor,
  generateSampleCoinFlips,
} from '../../utils/entropyUtils';
import { useEditHistory } from '../../utils/useEditHistory';
import BitBalanceBar from './BitBalanceBar';

interface EntropyCoinsProps {
  lang?: Language;
  targetBits: number;
  onBitsGenerated: (bits: string, sourceInfo: string) => void;
}

const CONTENT = {
  it: {
    title: '1. Monete (Lanci di Moneta)',
    desc: 'Annota i risultati del lancio di una moneta fisica. Ogni lancio indipendente fornisce 1 bit di entropia.',
    rawInputLabel: 'Inserisci i risultati dei lanci (T = Testa / 0, C = Croce / 1):',
    inputPlaceholder: 'Es.: TTCCCTCT o 0110101...',
    btnQuickHeads: '+ Testa (T)',
    btnQuickTails: '+ Croce (C)',
    btnClear: 'Cancella',
    btnUndo: 'Annulla',
    btnSample: 'Carica Esempio',
    vonNeumannTitle: 'Estrattore di Von Neumann (Rimozione bias)',
    vonNeumannDesc:
      'Se la moneta presenta un bias fisico (es. 55% Testa), l’algoritmo di John von Neumann esamina coppie consecutive: TC genera 0, CT genera 1, mentre TT e CC vengono scartate. La sequenza risultante è matematicamente priva di bias.',
    useVonNeumann: 'Abilita Estrattore di Von Neumann',
    debiasingBadge: 'Rimozione bias',
    statsRaw: 'Lanci inseriti',
    statsExtracted: 'Bit di entropia forniti',
    bitsKept: 'Bit conservati',
    discardedPairs: 'Coppie scartate',
    efficiency: 'Efficienza',
    targetReached: '✓ Target raggiunto',
    moreNeeded: 'bit mancanti',
    headsSymbol: 'T',
    tailsSymbol: 'C',
    sampleWarningTitle: 'Avviso Dati di Esempio — Non Usare per Fondi Reali:',
    sampleWarningText:
      'Questi lanci sono stati generati nel browser con crypto.getRandomValues() solo a scopo di test e dimostrazione. Per portafogli reali, cancella questo campo e lancia una moneta fisica offline.',
    biasAdviceTitle: 'Rilevamento e prevenzione del bias:',
    biasAdviceText:
      'Non iniziare a lanciare sempre dallo stesso lato. Fai ruotare energicamente la moneta e lasciala rimbalzare liberamente sul tavolo, oppure alterna la faccia iniziale tra un lancio e l’altro.',
    sourceInfo: (flips: number, bits: number) => `Monete (${flips} lanci -> ${bits} bit)`,
    sourceInfoDebiased: (flips: number, bits: number) =>
      `Monete (Von Neumann debiased: ${flips} lanci -> ${bits} bit)`,
  },
  en: {
    title: '1. Coins (Coin Flips)',
    desc: 'Write down the results of flipping a physical coin. Each independent flip provides 1 bit of entropy.',
    rawInputLabel: 'Write down your coin flip results (H = Heads / 0, T = Tails / 1):',
    inputPlaceholder: 'E.g.: HHTTHTHT or 0110101...',
    btnQuickHeads: '+ Heads (H)',
    btnQuickTails: '+ Tails (T)',
    btnClear: 'Clear',
    btnUndo: 'Undo',
    btnSample: 'Load Sample',
    vonNeumannTitle: 'Von Neumann Extractor (Unbiasing)',
    vonNeumannDesc:
      'If your coin has a physical bias (e.g. 55% Heads), John von Neumann’s algorithm inspects consecutive pairs: HT yields 0, TH yields 1, while HH and TT are discarded. The resulting stream is mathematically unbiased.',
    useVonNeumann: 'Enable Von Neumann Extractor',
    debiasingBadge: 'Debiasing',
    statsRaw: 'Flips entered',
    statsExtracted: 'Entropy bits provided',
    bitsKept: 'Bits Kept',
    discardedPairs: 'Discarded pairs',
    efficiency: 'Efficiency',
    targetReached: '✓ Target reached',
    moreNeeded: 'more bits needed',
    headsSymbol: 'H',
    tailsSymbol: 'T',
    sampleWarningTitle: 'Sample Data Warning — Do Not Use for Real Funds:',
    sampleWarningText:
      'These flips were generated in-browser via crypto.getRandomValues() for testing and demonstration only. For real funds, clear this input and flip a physical coin offline.',
    biasAdviceTitle: 'Detecting and preventing bias:',
    biasAdviceText:
      'Do not always start flipping from the same side. Spin the coin vigorously and let it bounce freely on a table, or alternate starting faces between flips.',
    sourceInfo: (flips: number, bits: number) => `Coins (${flips} flips -> ${bits} bits)`,
    sourceInfoDebiased: (flips: number, bits: number) =>
      `Coins (Von Neumann debiased: ${flips} flips -> ${bits} bits)`,
  },
};

function cleanInputToBinary(str: string, language: Language): string {
  const { headsSymbol, tailsSymbol } = CONTENT[language];
  const upper = str.toUpperCase();
  let bin = '';
  for (const ch of upper) {
    if (ch === headsSymbol || ch === '0') bin += '0';
    else if (ch === tailsSymbol || ch === '1') bin += '1';
  }
  return bin;
}

function convertFlipSymbols(str: string, fromLang: Language, toLang: Language): string {
  if (fromLang === toLang || !str) return str;
  const from = CONTENT[fromLang];
  const to = CONTENT[toLang];
  let converted = '';
  for (const ch of str) {
    if (/\s/.test(ch) || ch === '0' || ch === '1') {
      converted += ch;
      continue;
    }
    const upper = ch.toUpperCase();
    if (upper === from.headsSymbol) converted += to.headsSymbol;
    else if (upper === from.tailsSymbol) converted += to.tailsSymbol;
    else return '';
  }
  return converted;
}

interface CoinsSnapshot {
  rawFlips: string;
  usedSample: boolean;
}

const isSameCoinsSnapshot = (a: CoinsSnapshot, b: CoinsSnapshot) =>
  a.rawFlips === b.rawFlips && a.usedSample === b.usedSample;

export default function EntropyCoins({
  lang = 'en',
  targetBits,
  onBitsGenerated,
}: EntropyCoinsProps) {
  const t = CONTENT[lang];
  const {
    current: coinState,
    canUndo,
    push: pushHistory,
    undo: undoHistory,
    mapHistory,
  } = useEditHistory<CoinsSnapshot>({ rawFlips: '', usedSample: false }, isSameCoinsSnapshot);
  const { rawFlips, usedSample } = coinState;
  const [inputLang, setInputLang] = useState<Language>(lang);
  const [useVonNeumann, setUseVonNeumann] = useState<boolean>(false);
  const prevEffectLangRef = useRef<Language>(lang);
  const prevEffectRawFlipsRef = useRef<string>(rawFlips);

  if (inputLang !== lang) {
    const fromLang = inputLang;
    mapHistory((entry) => {
      const converted = convertFlipSymbols(entry.rawFlips, fromLang, lang);
      return {
        rawFlips: converted,
        usedSample: converted ? entry.usedSample : false,
      };
    });
    setInputLang(lang);
  }

  const rawBits = cleanInputToBinary(rawFlips, lang);
  const vnResult = vonNeumannExtractor(rawBits);
  const activeBits = useVonNeumann ? vnResult.extracted : rawBits;
  const isTargetReached = activeBits.length >= targetBits;

  useEffect(() => {
    const langChanged = prevEffectLangRef.current !== lang;
    const prevRaw = prevEffectRawFlipsRef.current;
    prevEffectLangRef.current = lang;
    prevEffectRawFlipsRef.current = rawFlips;

    if (!langChanged) return;
    if (!rawFlips && !prevRaw) return;

    const info = useVonNeumann
      ? t.sourceInfoDebiased(rawBits.length, activeBits.length)
      : t.sourceInfo(rawBits.length, activeBits.length);
    onBitsGenerated(activeBits, info);
  }, [lang, rawFlips, useVonNeumann, t, rawBits.length, activeBits, onBitsGenerated]);

  const syncParent = (nextRaw: string, vnActive: boolean) => {
    const bits = cleanInputToBinary(nextRaw, lang);
    const finalBits = vnActive ? vonNeumannExtractor(bits).extracted : bits;
    const info = vnActive
      ? t.sourceInfoDebiased(bits.length, finalBits.length)
      : t.sourceInfo(bits.length, finalBits.length);
    onBitsGenerated(finalBits, info);
  };

  const commitEdit = (nextRaw: string, nextUsedSample: boolean) => {
    pushHistory({ rawFlips: nextRaw, usedSample: nextRaw ? nextUsedSample : false });
    syncParent(nextRaw, useVonNeumann);
  };

  const trimCoinsToTarget = (val: string): string => {
    let trimmed = '';
    let bits = '';
    for (const ch of val) {
      trimmed += ch;
      const upper = ch.toUpperCase();
      if (upper === t.headsSymbol || ch === '0') bits += '0';
      else if (upper === t.tailsSymbol || ch === '1') bits += '1';
      else continue;

      const extractedLen = useVonNeumann ? vonNeumannExtractor(bits).extracted.length : bits.length;
      if (extractedLen >= targetBits) break;
    }
    return trimmed;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const nextBits = cleanInputToBinary(val, lang);
    if (isTargetReached && nextBits.length > rawBits.length) return;
    const nextActiveLen = useVonNeumann
      ? vonNeumannExtractor(nextBits).extracted.length
      : nextBits.length;
    const cappedVal = nextActiveLen > targetBits ? trimCoinsToTarget(val) : val;
    commitEdit(cappedVal, usedSample);
  };

  const handleToggleVn = (checked: boolean) => {
    setUseVonNeumann(checked);
    if (checked && usedSample) {
      pushHistory({ rawFlips: '', usedSample: false });
      syncParent('', true);
      return;
    }
    syncParent(rawFlips, checked);
  };

  const addQuickChar = (char: string) => {
    if (isTargetReached) return;
    commitEdit(rawFlips + char, usedSample);
  };

  const handleUndo = () => {
    const prev = undoHistory();
    if (prev !== null) {
      syncParent(prev.rawFlips, useVonNeumann);
    }
  };

  const handleClear = () => {
    commitEdit('', false);
  };

  const handleLoadSample = () => {
    if (isTargetReached) return;
    let batch = '';
    if (!useVonNeumann) {
      const remaining = targetBits - activeBits.length;
      batch = generateSampleCoinFlips(remaining, t.headsSymbol, t.tailsSymbol);
    } else {
      let accBits = rawBits;
      let guard = 0;
      while (vonNeumannExtractor(accBits).extracted.length < targetBits && guard < 200) {
        guard++;
        const chunk = generateSampleCoinFlips(64, t.headsSymbol, t.tailsSymbol);
        for (const ch of chunk) {
          batch += ch;
          accBits += ch === t.headsSymbol ? '0' : '1';
          if (vonNeumannExtractor(accBits).extracted.length >= targetBits) break;
        }
      }
    }
    commitEdit(rawFlips + batch, true);
  };

  const progressPercent = Math.min(100, (activeBits.length / targetBits) * 100);

  const headsCount = rawBits.split('0').length - 1;
  const tailsCount = rawBits.split('1').length - 1;

  return (
    <div className="space-y-5">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-bitpolito/5 dark:bg-white/5 border border-bitpolito/15 dark:border-white/20">
        <div>
          <h3 className="text-base font-bold text-bitpolito dark:text-white flex items-center gap-2">
            <span>🪙</span>
            <span>{t.title}</span>
          </h3>
          <p className="text-xs sm:text-sm text-bitpolito/80 dark:text-white/80 mt-0.5">
            {t.desc}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs font-semibold text-bitpolito/70 dark:text-white/70">
            {t.statsExtracted}:{' '}
            <span className="text-sm font-bold text-bitpolito dark:text-white font-mono">
              {activeBits.length} / {targetBits}
            </span>
          </div>
          <div className="w-32 h-2 bg-bitpolito/20 dark:bg-white/20 rounded-full mt-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                activeBits.length >= targetBits ? 'bg-emerald-500' : 'bg-bitpolito dark:bg-white'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Textarea for writing down coin results */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-bold uppercase tracking-wider text-bitpolito dark:text-white">
            {t.rawInputLabel}
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => addQuickChar(t.headsSymbol)}
              disabled={isTargetReached}
              className="text-xs font-bold px-2.5 py-1 rounded-lg border border-bitpolito/30 dark:border-white/30 hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              {t.btnQuickHeads}
            </button>
            <button
              type="button"
              onClick={() => addQuickChar(t.tailsSymbol)}
              disabled={isTargetReached}
              className="text-xs font-bold px-2.5 py-1 rounded-lg border border-bitpolito/30 dark:border-white/30 hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              {t.btnQuickTails}
            </button>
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
              disabled={rawFlips.length === 0}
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
          value={rawFlips}
          onChange={handleInputChange}
          placeholder={t.inputPlaceholder}
          className="w-full font-mono text-sm p-3.5 rounded-xl bg-white dark:bg-white/5 border-2 border-bitpolito/30 dark:border-white/30 focus:border-bitpolito dark:focus:border-white focus:outline-none transition-colors duration-150 text-bitpolito dark:text-white break-all tracking-wider resize-y"
        />

        <div className="flex items-center justify-between text-xs text-bitpolito/70 dark:text-white/70 mt-1">
          <span>
            {t.statsRaw}: <b className="font-mono text-bitpolito dark:text-white">{rawBits.length}</b> ({headsCount}{t.headsSymbol} / {tailsCount}{t.tailsSymbol})
          </span>
          <span>
            {activeBits.length >= targetBits
              ? t.targetReached
              : `${targetBits - activeBits.length} ${t.moreNeeded}`}
          </span>
        </div>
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

      {/* Von Neumann Extractor Feature */}
      <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 text-bitpolito dark:text-white">
        <div className="flex items-start sm:items-center justify-between gap-4 mb-2">
          <h4 className="font-bold text-sm sm:text-base">{t.vonNeumannTitle}</h4>
          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 font-bold shrink-0">
            {t.debiasingBadge}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-bitpolito/80 dark:text-white/80 mb-3">
          {t.vonNeumannDesc}
        </p>

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={useVonNeumann}
            onChange={(e) => handleToggleVn(e.target.checked)}
            className="w-4 h-4 rounded text-bitpolito dark:text-white accent-bitpolito cursor-pointer"
          />
          <span className="text-xs sm:text-sm font-semibold">{t.useVonNeumann}</span>
        </label>

        {useVonNeumann && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 mt-3 border-t border-amber-500/20 text-xs">
            <div className="p-2 rounded-lg bg-white/50 dark:bg-black/20">
              <span className="text-bitpolito/70 dark:text-white/70 block">{t.statsRaw}:</span>
              <span className="font-mono font-bold text-sm">{rawBits.length}</span>
            </div>
            <div className="p-2 rounded-lg bg-white/50 dark:bg-black/20">
              <span className="text-bitpolito/70 dark:text-white/70 block">{t.bitsKept}:</span>
              <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                {vnResult.keptPairs}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-white/50 dark:bg-black/20">
              <span className="text-bitpolito/70 dark:text-white/70 block">{t.discardedPairs}:</span>
              <span className="font-mono font-bold text-sm text-red-500">{vnResult.discardedPairs}</span>
            </div>
            <div className="p-2 rounded-lg bg-white/50 dark:bg-black/20">
              <span className="text-bitpolito/70 dark:text-white/70 block">{t.efficiency}:</span>
              <span className="font-mono font-bold text-sm">{vnResult.efficiency.toFixed(1)}%</span>
            </div>
          </div>
        )}
      </div>

      {/* Resulting Bit Balance */}
      <BitBalanceBar bits={activeBits} lang={lang} />

      {/* Bias Advice */}
      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-bitpolito/5 dark:bg-white/5 border border-bitpolito/20 dark:border-white/20 text-xs">
        <span className="text-base shrink-0">💡</span>
        <div>
          <span className="font-bold text-bitpolito dark:text-white">{t.biasAdviceTitle} </span>
          <span className="text-bitpolito/80 dark:text-white/80">{t.biasAdviceText}</span>
        </div>
      </div>
    </div>
  );
}

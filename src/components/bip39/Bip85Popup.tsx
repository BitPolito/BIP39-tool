import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckIcon, CopyIcon } from './IntermediateNodes';
import { BIP85_MAX_BYTE_LENGTH, BIP85_MIN_BYTE_LENGTH } from './utils/derivationLogic';
import type { Bip85PopupProps } from './utils/interfaceUI';
import {
  BIP85_APPLICATION_OPTIONS,
  CONTENT,
  MNEMONIC_LANGUAGE_OPTIONS,
} from './utils/utilsBip39';

function ChevronDownIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`w-4 h-4 fill-none stroke-current pointer-events-none ${className}`}
      viewBox="0 0 24 24"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

/**
 * Floating left-side popup for configuring BIP85 parameters and displaying the derived BIP85 child key.
 */
export default function Bip85Popup({
  lang,
  application,
  mnemonicLanguage,
  wordCount,
  byteLength,
  index,
  childKey,
  hidePrivateInfo,
  copiedId,
  onApplicationChange,
  onLanguageChange,
  onWordCountChange,
  onByteLengthChange,
  onIndexChange,
  onCopy,
  onClose,
}: Bip85PopupProps) {
  const t = CONTENT[lang];
  const [isAppMenuOpen, setIsAppMenuOpen] = useState<boolean>(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState<boolean>(false);
  const [draftByteLengthInput, setDraftByteLengthInput] = useState<string | null>(null);
  const [draftIndexInput, setDraftIndexInput] = useState<string | null>(null);
  const appMenuRef = useRef<HTMLDivElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  const isBip39App = application === 'bip39';
  const isHexApp = application === 'hex';
  const isMnemonicLengthDisabled = application === 'wif' || application === 'xprv';

  const selectedApplicationOption = useMemo(
    () =>
      BIP85_APPLICATION_OPTIONS.find((option) => option.id === application) ??
      BIP85_APPLICATION_OPTIONS[0],
    [application],
  );

  const selectedLanguageOption = useMemo(
    () =>
      MNEMONIC_LANGUAGE_OPTIONS.find((option) => option.id === mnemonicLanguage) ??
      MNEMONIC_LANGUAGE_OPTIONS[0],
    [mnemonicLanguage],
  );

  // Close dropdowns on outside click; close dropdown or popup on Escape
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (isAppMenuOpen && appMenuRef.current && !appMenuRef.current.contains(e.target as Node)) {
        setIsAppMenuOpen(false);
      }
      if (isLangMenuOpen && langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (isAppMenuOpen) {
        setIsAppMenuOpen(false);
      } else if (isLangMenuOpen) {
        setIsLangMenuOpen(false);
      } else {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isAppMenuOpen, isLangMenuOpen, onClose]);

  return (
    <aside
      role="dialog"
      aria-label={t.bip85Title}
      className="fixed left-3 sm:left-6 top-20 sm:top-24 z-40 w-[calc(100vw-1.5rem)] sm:w-[350px] max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl bg-white dark:bg-bitpolito border-2 border-bitpolito dark:border-white shadow-2xl p-4 sm:p-5 text-bitpolito dark:text-white animate-in fade-in duration-150"
    >
      {/* Popup Header */}
      <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-bitpolito/15 dark:border-white/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-bitpolito text-white dark:bg-white dark:text-bitpolito">
              BIP85
            </span>
            <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
              {t.bip85Title}
            </h3>
          </div>
          <p className="mt-1 text-[11px] text-bitpolito/70 dark:text-white/75 leading-snug">
            {t.bip85Subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="p-1 rounded-lg hover:bg-bitpolito/10 dark:hover:bg-white/15 text-bitpolito dark:text-white transition-colors cursor-pointer text-base leading-none shrink-0"
        >
          ✕
        </button>
      </div>

      <div className="space-y-4">
        {/* Application dropdown (bip39, wif, hex, xprv) */}
        <div>
          <label
            id="bip85ApplicationLabel"
            htmlFor="bip85ApplicationSelect"
            className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-bitpolito/80 dark:text-white/90"
          >
            {t.bip85ApplicationLabel}
          </label>
          <div className="relative" ref={appMenuRef}>
            <button
              id="bip85ApplicationSelect"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isAppMenuOpen}
              aria-labelledby="bip85ApplicationLabel bip85ApplicationSelect"
              onClick={() => setIsAppMenuOpen((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-bitpolito border-2 border-bitpolito/40 dark:border-white/40 text-bitpolito dark:text-white hover:border-bitpolito dark:hover:border-white focus:outline-none focus:border-bitpolito dark:focus:border-white shadow-xs cursor-pointer transition-colors"
            >
              <span className="truncate">{selectedApplicationOption.label}</span>
              <ChevronDownIcon
                className={`shrink-0 text-bitpolito/70 dark:text-white/70 transition-transform duration-150 ${
                  isAppMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isAppMenuOpen && (
              <ul
                role="listbox"
                aria-labelledby="bip85ApplicationLabel"
                className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl overflow-hidden py-1 bg-white dark:bg-bitpolito border-2 border-bitpolito/40 dark:border-white/40 shadow-xl"
              >
                {BIP85_APPLICATION_OPTIONS.map((option) => {
                  const isSelected = option.id === application;
                  return (
                    <li key={option.id} role="presentation">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setIsAppMenuOpen(false);
                          onApplicationChange(option.id);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-bitpolito text-white dark:bg-white dark:text-bitpolito'
                            : 'text-bitpolito hover:bg-bitpolito/10 dark:text-white dark:hover:bg-white/15'
                        }`}
                      >
                        <span className="truncate">{option.label}</span>
                        {isSelected && <CheckIcon />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Language wordlist dropdown (matching main menu) */}
        <div className={isBip39App ? '' : 'opacity-50'}>
          <label
            id="bip85LanguageLabel"
            htmlFor="bip85LanguageSelect"
            className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-bitpolito/80 dark:text-white/90"
          >
            {t.bip85LanguageLabel}
          </label>
          <div className="relative" ref={langMenuRef}>
            <button
              id="bip85LanguageSelect"
              type="button"
              disabled={!isBip39App}
              aria-haspopup="listbox"
              aria-expanded={isBip39App && isLangMenuOpen}
              aria-labelledby="bip85LanguageLabel bip85LanguageSelect"
              onClick={() => {
                if (!isBip39App) return;
                setIsLangMenuOpen((prev) => !prev);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-bitpolito border-2 border-bitpolito/40 dark:border-white/40 text-bitpolito dark:text-white shadow-xs transition-colors ${
                isBip39App
                  ? 'hover:border-bitpolito dark:hover:border-white focus:outline-none focus:border-bitpolito dark:focus:border-white cursor-pointer'
                  : 'cursor-not-allowed'
              }`}
            >
              <span className="truncate">{selectedLanguageOption.label}</span>
              <ChevronDownIcon
                className={`shrink-0 text-bitpolito/70 dark:text-white/70 transition-transform duration-150 ${
                  isBip39App && isLangMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isBip39App && isLangMenuOpen && (
              <ul
                role="listbox"
                aria-labelledby="bip85LanguageLabel"
                className="absolute left-0 right-0 mt-1.5 z-50 max-h-56 overflow-y-auto rounded-xl py-1 bg-white dark:bg-bitpolito border-2 border-bitpolito/40 dark:border-white/40 shadow-xl"
              >
                {MNEMONIC_LANGUAGE_OPTIONS.map((option) => {
                  const isSelected = option.id === mnemonicLanguage;
                  return (
                    <li key={option.id} role="presentation">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setIsLangMenuOpen(false);
                          onLanguageChange(option.id);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-bitpolito text-white dark:bg-white dark:text-bitpolito'
                            : 'text-bitpolito hover:bg-bitpolito/10 dark:text-white dark:hover:bg-white/15'
                        }`}
                      >
                        <span className="truncate">{option.label}</span>
                        {isSelected && <CheckIcon />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Byte length (16-64) when HEX is selected, otherwise Mnemonic length (12/24) */}
        {isHexApp ? (
          <div>
            <label
              htmlFor="bip85ByteLengthInput"
              className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-bitpolito/80 dark:text-white/90"
            >
              {t.bip85ByteLengthLabel}
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-label={t.bip85DecreaseByteLengthAria}
                disabled={byteLength <= BIP85_MIN_BYTE_LENGTH}
                onClick={() => {
                  setDraftByteLengthInput(null);
                  onByteLengthChange(Math.max(BIP85_MIN_BYTE_LENGTH, byteLength - 1));
                }}
                className="w-8 h-8 rounded-lg text-xs font-black border border-bitpolito/35 dark:border-white/35 bg-white dark:bg-white/10 text-bitpolito dark:text-white hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-inherit"
              >
                −
              </button>
              <input
                id="bip85ByteLengthInput"
                type="number"
                min={BIP85_MIN_BYTE_LENGTH}
                max={BIP85_MAX_BYTE_LENGTH}
                step={1}
                value={draftByteLengthInput ?? String(byteLength)}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftByteLengthInput(raw);
                  if (raw.trim() === '') return;
                  const parsed = Number(raw);
                  if (
                    Number.isInteger(parsed) &&
                    parsed >= BIP85_MIN_BYTE_LENGTH &&
                    parsed <= BIP85_MAX_BYTE_LENGTH
                  ) {
                    onByteLengthChange(parsed);
                  }
                }}
                onBlur={() => setDraftByteLengthInput(null)}
                className="w-20 px-2.5 py-1.5 rounded-xl font-mono text-xs font-extrabold text-center bg-white dark:bg-black/30 border-2 border-bitpolito/35 dark:border-white/35 text-bitpolito dark:text-white focus:outline-none focus:border-bitpolito dark:focus:border-white shadow-2xs"
              />
              <button
                type="button"
                aria-label={t.bip85IncreaseByteLengthAria}
                disabled={byteLength >= BIP85_MAX_BYTE_LENGTH}
                onClick={() => {
                  setDraftByteLengthInput(null);
                  onByteLengthChange(Math.min(BIP85_MAX_BYTE_LENGTH, byteLength + 1));
                }}
                className="w-8 h-8 rounded-lg text-xs font-black border border-bitpolito/35 dark:border-white/35 bg-white dark:bg-white/10 text-bitpolito dark:text-white hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-inherit"
              >
                +
              </button>
              <span className="ml-1 font-mono text-[11px] font-bold text-bitpolito/65 dark:text-white/70">
                {t.bip85BytesUnit}
              </span>
            </div>
          </div>
        ) : (
          <div className={isMnemonicLengthDisabled ? 'opacity-50' : ''}>
            <span className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-bitpolito/80 dark:text-white/90">
              {t.bip85MnemonicLengthLabel}
            </span>
            <div className="grid grid-cols-2 gap-1.5 bg-bitpolito/5 dark:bg-black/25 border border-bitpolito/25 dark:border-white/30 rounded-xl p-1">
              <button
                type="button"
                disabled={isMnemonicLengthDisabled}
                onClick={() => onWordCountChange(12)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                  isMnemonicLengthDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                } ${
                  wordCount === 12
                    ? 'bg-bitpolito text-white dark:bg-white dark:text-bitpolito shadow-xs'
                    : 'text-bitpolito/75 dark:text-white/75 hover:text-bitpolito dark:hover:text-white'
                }`}
              >
                {t.customMnemonicWords12}
              </button>
              <button
                type="button"
                disabled={isMnemonicLengthDisabled}
                onClick={() => onWordCountChange(24)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                  isMnemonicLengthDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                } ${
                  wordCount === 24
                    ? 'bg-bitpolito text-white dark:bg-white dark:text-bitpolito shadow-xs'
                    : 'text-bitpolito/75 dark:text-white/75 hover:text-bitpolito dark:hover:text-white'
                }`}
              >
                {t.customMnemonicWords24}
              </button>
            </div>
          </div>
        )}

        {/* BIP85 index (- / input / + matching main index selector) */}
        <div>
          <label
            htmlFor="bip85IndexInput"
            className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-bitpolito/80 dark:text-white/90"
          >
            {t.bip85IndexLabel}
          </label>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              aria-label={t.bip85DecreaseIndexAria}
              disabled={index <= 0}
              onClick={() => {
                setDraftIndexInput(null);
                onIndexChange(Math.max(0, index - 1));
              }}
              className="w-8 h-8 rounded-lg text-xs font-black border border-bitpolito/35 dark:border-white/35 bg-white dark:bg-white/10 text-bitpolito dark:text-white hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-inherit"
            >
              −
            </button>
            <input
              id="bip85IndexInput"
              type="number"
              min={0}
              max={2147483647}
              step={1}
              value={draftIndexInput ?? String(index)}
              onChange={(e) => {
                const raw = e.target.value;
                setDraftIndexInput(raw);
                if (raw.trim() === '') return;
                const parsed = Number(raw);
                if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 0x7fffffff) {
                  onIndexChange(parsed);
                }
              }}
              onBlur={() => setDraftIndexInput(null)}
              className="w-24 px-2.5 py-1.5 rounded-xl font-mono text-xs font-extrabold text-center bg-white dark:bg-black/30 border-2 border-bitpolito/35 dark:border-white/35 text-bitpolito dark:text-white focus:outline-none focus:border-bitpolito dark:focus:border-white shadow-2xs"
            />
            <button
              type="button"
              aria-label={t.bip85IncreaseIndexAria}
              onClick={() => {
                setDraftIndexInput(null);
                onIndexChange(Math.min(0x7fffffff, index + 1));
              }}
              className="w-8 h-8 rounded-lg text-xs font-black border border-bitpolito/35 dark:border-white/35 bg-white dark:bg-white/10 text-bitpolito dark:text-white hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito transition-colors cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        {/* BIP85 child key result */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-bitpolito/80 dark:text-white/90">
              {t.bip85ChildKeyLabel}
            </span>
            {childKey !== '' && !hidePrivateInfo && (
              <button
                type="button"
                onClick={() => onCopy(childKey, 'bip85-child-key')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-bitpolito/10 dark:bg-white/15 hover:bg-bitpolito hover:text-white dark:hover:bg-white dark:hover:text-bitpolito transition-colors cursor-pointer"
              >
                {copiedId === 'bip85-child-key' ? (
                  <>
                    <CheckIcon />
                    <span>{t.copied}</span>
                  </>
                ) : (
                  <>
                    <CopyIcon />
                    <span>{t.copy}</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="p-3 rounded-xl bg-bitpolito/5 dark:bg-black/30 border border-bitpolito/25 dark:border-white/30 min-h-[76px] flex items-center">
            {hidePrivateInfo ? (
              <p className="text-xs font-semibold text-bitpolito/65 dark:text-white/65">
                {t.bip85ChildKeyHidden}
              </p>
            ) : childKey !== '' ? (
              <p className="font-mono text-xs break-all text-bitpolito dark:text-white select-all leading-relaxed">
                {childKey}
              </p>
            ) : (
              <p className="text-xs italic text-bitpolito/55 dark:text-white/55">
                {t.bip85ChildKeyPlaceholder}
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

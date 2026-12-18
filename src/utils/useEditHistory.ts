import { useState } from 'react';

const DEFAULT_MAX_HISTORY = 200;

/**
 * Stack-based edit history hook that supports undoing single edits,
 * deletions, clears, and batch sample additions.
 */
export function useEditHistory<T>(
  initialValue: T,
  isEqual: (a: T, b: T) => boolean = Object.is,
  maxEntries = DEFAULT_MAX_HISTORY
) {
  const [stack, setStack] = useState<T[]>([initialValue]);

  const current = stack[stack.length - 1];
  const canUndo = stack.length > 1;

  const push = (next: T) => {
    if (isEqual(current, next)) return;
    setStack((prev) => {
      const top = prev[prev.length - 1];
      if (isEqual(top, next)) return prev;
      return [...prev, next].slice(-maxEntries);
    });
  };

  const undo = (): T | null => {
    if (stack.length <= 1) return null;
    const previous = stack[stack.length - 2];
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    return previous;
  };

  const mapHistory = (mapper: (entry: T) => T) => {
    setStack((prev) => {
      const deduped: T[] = [];
      for (const item of prev.map(mapper)) {
        if (deduped.length === 0 || !isEqual(deduped[deduped.length - 1], item)) {
          deduped.push(item);
        }
      }
      return deduped.length > 0 ? deduped : [initialValue];
    });
  };

  return { current, canUndo, push, undo, mapHistory };
}

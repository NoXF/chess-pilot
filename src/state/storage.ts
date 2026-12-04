import { Chess } from 'chess.js';
import { openings, traps } from '../domain/openings.js';
import type { LearningStats, Mistake, ReviewSchedule } from '../domain/types.js';

// Keep the original key so existing training history survives the migration.
export const STORAGE_KEY = 'chess-pilot-v1';

export function emptyStats(): LearningStats {
  return { attempts: 0, correct: 0, sessions: 0, reviews: {}, mistakes: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isSchedule(value: unknown): value is ReviewSchedule {
  return (
    isRecord(value) &&
    isCount(value.days) &&
    isCount(value.due) &&
    isCount(value.attempts)
  );
}

function isMistake(value: unknown): value is Mistake {
  if (!isRecord(value)) return false;
  const opening = openings.find((item) => item.id === value.opening);
  if (
    !opening ||
    typeof value.id !== 'string' ||
    typeof value.fen !== 'string' ||
    typeof value.expected !== 'string' ||
    typeof value.san !== 'string' ||
    !Number.isInteger(value.lineIndex) ||
    typeof value.lineIndex !== 'number' ||
    !opening.lines[value.lineIndex] ||
    (value.side !== 'w' && value.side !== 'b')
  )
    return false;
  if (value.trapId !== undefined && !traps.some((trap) => trap.id === value.trapId))
    return false;
  try {
    const board = new Chess(value.fen);
    if (board.turn() !== value.side) return false;
    board.move(value.expected);
    return true;
  } catch {
    return false;
  }
}

/** Treat browser storage as untrusted input; a malformed entry must not crash the UI. */
export function parseStats(raw: string | null): LearningStats {
  const defaults = emptyStats();
  if (!raw) return defaults;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return defaults;
  }
  if (!isRecord(value)) return defaults;

  const attempts = isCount(value.attempts) ? value.attempts : 0;
  return {
    attempts,
    correct: isCount(value.correct) ? Math.min(value.correct, attempts) : 0,
    sessions: isCount(value.sessions) ? value.sessions : 0,
    reviews: isRecord(value.reviews)
      ? Object.fromEntries(
          Object.entries(value.reviews).filter(
            (entry): entry is [string, ReviewSchedule] => isSchedule(entry[1]),
          ),
        )
      : {},
    mistakes: Array.isArray(value.mistakes) ? value.mistakes.filter(isMistake) : [],
  };
}

export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export class LearningStore {
  readonly stats: LearningStats;
  unavailable = false;

  constructor(private storage?: StoragePort) {
    try {
      this.stats = parseStats(storage?.getItem(STORAGE_KEY) ?? null);
      this.unavailable = !storage;
    } catch {
      this.stats = emptyStats();
      this.unavailable = true;
    }
  }

  save(): void {
    try {
      if (!this.storage) throw new Error('Storage unavailable');
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.stats));
      this.unavailable = false;
    } catch {
      this.unavailable = true;
    }
  }
}

import { ResearchTree, type ResearchTreeData } from './research-tree.js';
import { Chess, SQUARES } from 'chess.js';
import type { Color, PieceSymbol } from 'chess.js';
import type { StoragePort } from './storage.js';
import { PositionEditor, validatePosition } from './research.js';

export const RESEARCH_KEY = 'chess-pilot-research-v1';
export interface ResearchSnapshot {
  name: string;
  startFen: string;
  moves: string[];
  tree?: ResearchTreeData;
  flipped: boolean;
  draft?: { placement: string; turn: Color };
}
export interface SavedResearch {
  id: string;
  updatedAt: number;
  position: ResearchSnapshot;
}

export function captureResearch(
  game: Chess,
  name: string,
  flipped: boolean,
  editor: PositionEditor | null,
): ResearchSnapshot {
  const history = game.history({ verbose: true });
  return {
    name,
    startFen: history[0]?.before ?? game.fen(),
    moves: history.map((move) => move.san),
    flipped,
    ...(editor
      ? { draft: { placement: editor.fen.split(' ')[0], turn: editor.turn } }
      : {}),
  };
}

export function restoreGame(snapshot: ResearchSnapshot): Chess {
  if (snapshot.tree)
    return ResearchTree.restore(snapshot.startFen, snapshot.tree).boardAt();
  const game = new Chess(snapshot.startFen);
  snapshot.moves.forEach((move) => game.move(move));
  return game;
}

export function restoreEditor(snapshot: ResearchSnapshot): PositionEditor | null {
  if (!snapshot.draft) return null;
  const editor = new PositionEditor(restoreGame(snapshot).fen());
  const board = new Chess(`${snapshot.draft.placement} ${snapshot.draft.turn} - - 0 1`, {
    skipValidation: true,
  });
  editor.board.clear();
  for (const square of SQUARES) {
    const piece = board.get(square);
    if (piece)
      editor.board.put({ color: piece.color, type: piece.type as PieceSymbol }, square);
  }
  editor.turn = snapshot.draft.turn;
  return editor;
}

function parseSnapshot(value: unknown): ResearchSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<ResearchSnapshot>;
  if (
    typeof item.name !== 'string' ||
    item.name.length > 120 ||
    typeof item.startFen !== 'string' ||
    validatePosition(item.startFen) ||
    !Array.isArray(item.moves) ||
    !item.moves.every((move) => typeof move === 'string') ||
    typeof item.flipped !== 'boolean'
  )
    return null;
  if (
    item.draft &&
    (typeof item.draft.placement !== 'string' ||
      !/^([prnbqkPRNBQK1-8]+\/){7}[prnbqkPRNBQK1-8]+$/.test(item.draft.placement) ||
      !['w', 'b'].includes(item.draft.turn))
  )
    return null;
  try {
    const snapshot = item as ResearchSnapshot;
    restoreGame(snapshot);
    restoreEditor(snapshot);
    return snapshot;
  } catch {
    return null;
  }
}

/** Separate key from learning statistics; each archive is validated independently. */
export class ResearchStore {
  current: ResearchSnapshot | null = null;
  saved: SavedResearch[] = [];
  unavailable = false;
  constructor(private storage?: StoragePort) {
    try {
      const raw = storage?.getItem(RESEARCH_KEY);
      const data = raw ? JSON.parse(raw) : null;
      this.current = parseSnapshot(data?.current);
      if (Array.isArray(data?.saved)) {
        for (const entry of data.saved) {
          const position = parseSnapshot(entry?.position);
          if (
            position &&
            typeof entry.id === 'string' &&
            Number.isFinite(entry.updatedAt) &&
            !this.saved.some((item) => item.id === entry.id)
          )
            this.saved.push({ id: entry.id, updatedAt: entry.updatedAt, position });
        }
      }
      this.unavailable = !storage;
    } catch {
      this.unavailable = true;
    }
  }
  persist(): void {
    try {
      if (!this.storage) throw new Error('Unavailable');
      this.storage.setItem(
        RESEARCH_KEY,
        JSON.stringify({ current: this.current, saved: this.saved }),
      );
      this.unavailable = false;
    } catch {
      this.unavailable = true;
    }
  }
  saveCopy(position: ResearchSnapshot): void {
    this.saved.unshift({
      id: crypto.randomUUID(),
      updatedAt: Date.now(),
      position: structuredClone(position),
    });
    this.persist();
  }
  rename(id: string, name: string): void {
    const item = this.saved.find((entry) => entry.id === id);
    if (item && name.trim()) {
      item.position.name = name.trim().slice(0, 120);
      item.updatedAt = Date.now();
      this.persist();
    }
  }
  remove(id: string): void {
    this.saved = this.saved.filter((item) => item.id !== id);
    this.persist();
  }
}

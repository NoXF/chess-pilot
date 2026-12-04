import { Preferences } from './preferences.js';
import { ResearchTree, type ResearchTreeData } from './research-tree.js';
import {
  ResearchStore,
  captureResearch,
  restoreGame,
  restoreEditor,
} from './research-storage.js';
import { PositionEditor, validatePosition } from './research.js';
import type { AnalysisState, MoveAttempt } from '../engine/types.js';
import { Chess } from 'chess.js';
import type { Color, Square } from 'chess.js';
import { openings, traps, explain } from '../domain/openings.js';
import { classify, nextReview } from '../domain/trainer.js';
import type {
  Feedback,
  Mistake,
  MoveInput,
  Opening,
  Page,
  TrainingMode,
  Trap,
} from '../domain/types.js';
import { LearningStore } from './storage.js';

/** Owns one training session. No DOM access: transitions can be tested independently. */
export class TrainingSession {
  readonly expandedSections = new Set<string>();
  researchTree = ResearchTree.fromGame(new Chess());
  deletedVariation: ResearchTreeData | null = null;
  researchName = '未命名研究';
  freeMode = false;
  editor: PositionEditor | null = null;
  researchError: string | null = null;
  analysis: AnalysisState = { status: 'loading' };
  analysisRevision = 0;
  lastAttempt: MoveAttempt | null = null;

  side: Color = 'w';
  opening: Opening = openings[0];
  lineIndex = 0;
  game = new Chess();
  selected: Square | null = null;
  flipped = false;
  mode: TrainingMode = 'learn';
  page: Page = 'train';
  feedback: Feedback | null = null;
  hint = false;
  done = false;
  trap: Trap | null = null;
  failed = false;
  reviewItem: Mistake | null = null;

  constructor(
    readonly store: LearningStore,
    readonly researchStore = new ResearchStore(),
    readonly preferences = new Preferences(),
  ) {}

  get engineEnabled(): boolean {
    return this.preferences.engineEnabled;
  }

  toggleEngine(): void {
    this.preferences.setEngineEnabled(!this.engineEnabled);
    this.analysisRevision++;
    this.analysis = { status: this.engineEnabled ? 'loading' : 'disabled' };
  }

  get stats() {
    return this.store.stats;
  }
  get line() {
    return this.opening.lines[this.lineIndex];
  }
  get expected(): string | undefined {
    return (
      this.reviewItem?.expected ??
      this.trap?.safe ??
      this.line.moves[this.game.history().length]
    );
  }
  get progress(): number {
    if (this.trap || this.reviewItem) return this.done ? 100 : 0;
    return Math.round((this.game.history().length / this.line.moves.length) * 100);
  }

  dueCount(now = Date.now()): number {
    return Object.values(this.stats.reviews).filter((review) => review.due <= now).length;
  }

  start(): void {
    this.game = new Chess();
    this.resetAttempt();
    this.reviewItem = null;
    if (this.trap) {
      this.trap.setup.forEach((move) => this.game.move(move));
      this.side = this.trap.side;
    } else if (this.side === 'b') {
      this.game.move(this.line.moves[0]);
    }
    this.flipped = this.side === 'b';
  }

  restart(): void {
    if (!this.reviewItem) {
      this.start();
      return;
    }
    this.game = new Chess(this.reviewItem.fen);
    this.resetAttempt();
  }

  private resetAttempt(): void {
    this.analysisRevision++;
    this.lastAttempt = null;
    this.selected = null;
    this.feedback = null;
    this.hint = false;
    this.done = false;
    this.failed = false;
  }

  selectSide(side: Color): void {
    const opening = openings.find((item) => item.side === side);
    if (opening) this.selectOpening(opening.id);
  }

  selectOpening(id: string, lineIndex = 0): void {
    const opening = openings.find((item) => item.id === id);
    if (!opening || !opening.lines[lineIndex]) return;
    this.freeMode = false;
    this.editor = null;
    this.opening = opening;
    this.side = opening.side;
    this.lineIndex = lineIndex;
    this.trap = null;
    this.page = 'train';
    this.start();
  }

  selectLine(index: number): void {
    if (!this.opening.lines[index] || this.trap || this.reviewItem) return;
    this.lineIndex = index;
    this.start();
  }

  startTrap(id: string): void {
    const trap = traps.find((item) => item.id === id);
    if (!trap) return;
    this.opening = openings.find((item) => item.id === trap.opening)!;
    this.lineIndex = 0;
    this.freeMode = false;
    this.editor = null;
    this.trap = trap;
    this.page = 'train';
    this.start();
  }

  startReview(index: number): void {
    const mistake = this.stats.mistakes[index];
    if (!mistake) return;
    const opening = openings.find((item) => item.id === mistake.opening);
    if (!opening) return;
    this.opening = opening;
    this.lineIndex = mistake.lineIndex;
    this.side = mistake.side;
    this.trap = traps.find((item) => item.id === mistake.trapId) ?? null;
    this.start();
    this.freeMode = false;
    this.editor = null;
    this.reviewItem = mistake;
    this.game = new Chess(mistake.fen);
    this.page = 'train';
    this.mode = 'test';
  }

  nextLine(): void {
    this.selectOpening(this.opening.id, (this.lineIndex + 1) % this.opening.lines.length);
  }

  persistResearch(): void {
    if (!this.freeMode) return;
    this.researchStore.current = captureResearch(
      this.game,
      this.researchName,
      this.flipped,
      this.editor,
    );
    this.researchStore.current.tree = this.researchTree.snapshot();
    this.researchStore.persist();
  }

  restoreResearch(snapshot = this.researchStore.current): boolean {
    if (!snapshot) return false;
    this.game = restoreGame(snapshot);
    this.startResearch();
    if (snapshot.tree)
      this.researchTree = ResearchTree.restore(snapshot.startFen, snapshot.tree);
    this.researchName = snapshot.name;
    this.flipped = snapshot.flipped;
    this.editor = restoreEditor(snapshot);
    return true;
  }

  saveResearch(): void {
    this.persistResearch();
    if (this.researchStore.current)
      this.researchStore.saveCopy(this.researchStore.current);
  }

  startResearch(): void {
    this.deletedVariation = null;
    this.researchTree = ResearchTree.fromGame(this.game);
    this.page = 'analysis';
    this.freeMode = true;
    this.editor = null;
    this.researchError = null;
    this.resetAttempt();
  }

  importPosition(fen: string): boolean {
    this.researchError = validatePosition(fen.trim());
    if (this.researchError) return false;
    this.game = new Chess(fen.trim());
    this.startResearch();
    return true;
  }

  undoResearch(): void {
    if (!this.freeMode || this.editor) return;
    this.seekResearch(this.researchTree.parent());
  }

  seekResearch(id: number): void {
    if (
      !this.freeMode ||
      this.editor ||
      !Number.isInteger(id) ||
      id < 0 ||
      id > this.researchTree.nodes.length
    )
      return;
    this.game = this.researchTree.boardAt(id);
    this.researchTree.cursor = id;
    this.resetAttempt();
    this.researchError = null;
    const move = this.game.history({ verbose: true }).at(-1);
    if (move)
      this.lastAttempt = {
        beforeFen: move.before,
        afterFen: move.after,
        san: move.san,
        uci: move.from + move.to + (move.promotion ?? ''),
        mover: move.color,
        accepted: true,
      };
  }

  deleteResearchVariation(id: number): void {
    if (!this.freeMode || this.editor) return;
    const previous = this.researchTree.snapshot();
    if (!this.researchTree.remove(id)) return;
    this.deletedVariation = previous;
    this.seekResearch(this.researchTree.cursor);
  }

  undoVariationDeletion(): void {
    if (!this.deletedVariation || this.editor) return;
    this.researchTree = ResearchTree.restore(
      this.researchTree.startFen,
      this.deletedVariation,
    );
    this.deletedVariation = null;
    this.seekResearch(this.researchTree.cursor);
  }

  beginEditing(): void {
    this.editor = new PositionEditor(this.game.fen());
    this.selected = null;
    this.analysisRevision++;
  }

  private playResearch(move: MoveInput): void {
    if (this.editor || this.game.isGameOver()) return;
    const beforeFen = this.game.fen();
    try {
      const played = this.game.move(move);
      this.researchTree.add(played.san);
      this.deletedVariation = null;
      this.lastAttempt = {
        beforeFen,
        afterFen: this.game.fen(),
        san: played.san,
        uci: played.from + played.to + (played.promotion ?? ''),
        mover: played.color,
        accepted: true,
      };
      this.selected = null;
      this.feedback = null;
      this.researchError = null;
      this.analysisRevision++;
    } catch {
      this.researchError = '这一步不合法，请检查王的安全与棋子走法';
    }
  }

  play(move: MoveInput): void {
    if (this.freeMode) {
      this.playResearch(move);
      return;
    }
    if (this.done) return;
    const result = classify(this.game, move, this.opening, this.expected);
    this.feedback = result;
    if (result.kind === 'illegal') return;

    const candidate = new Chess(this.game.fen());
    const played = candidate.move(move);
    this.lastAttempt = {
      beforeFen: this.game.fen(),
      afterFen: candidate.fen(),
      san: played.san,
      uci: played.from + played.to + (played.promotion ?? ''),
      mover: played.color,
      accepted: result.kind === 'book',
    };
    this.analysisRevision++;
    this.record(result.kind === 'book', result.san);
    this.selected = null;
    this.hint = false;
    if (result.kind !== 'book') return;

    this.game.move(move);
    this.feedback.text = this.trap
      ? '成功避开陷阱。' + this.trap.text
      : explain(result.san, this.opening);
    if (this.reviewItem || this.trap || this.atEndOfLine()) {
      this.finish();
      return;
    }
    // Only the selected course supplies the opponent's reply.
    this.game.move(this.line.moves[this.game.history().length]);
    if (this.atEndOfLine()) this.finish();
  }

  private atEndOfLine(): boolean {
    return this.game.history().length >= this.line.moves.length;
  }

  private record(correct: boolean, san: string): void {
    this.stats.attempts++;
    if (correct) {
      this.stats.correct++;
    } else {
      this.failed = true;
      const id = `${this.opening.id}:${this.game.fen()}`;
      if (!this.stats.mistakes.some((mistake) => mistake.id === id)) {
        this.stats.mistakes.push({
          id,
          opening: this.opening.id,
          lineIndex: this.lineIndex,
          fen: this.game.fen(),
          expected: this.expected!,
          san,
          side: this.side,
          trapId: this.trap?.id,
        });
      }
      this.stats.reviews[id] = nextReview(this.stats.reviews[id], false);
    }
    this.store.save();
  }

  private finish(): void {
    this.done = true;
    this.stats.sessions++;
    const id =
      this.reviewItem?.id ??
      `${this.opening.id}:${this.lineIndex}:${this.trap?.id ?? 'line'}`;
    this.stats.reviews[id] = nextReview(this.stats.reviews[id], !this.failed);
    this.store.save();
  }
}

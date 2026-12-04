import { Chess } from 'chess.js';
import { openings, traps } from './openings.js';
import type { Feedback, MoveInput, Opening, ReviewSchedule } from './types.js';

/** Ignore move counters when matching a training position reached by another move order. */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

const trapPositions = traps.map((trap) => {
  const board = new Chess();
  trap.setup.forEach((move) => board.move(move));
  return { trap, position: positionKey(board.fen()) };
});

function isAlternativeLine(position: string, san: string, opening: Opening): boolean {
  return opening.lines.some((line) => {
    const board = new Chess();
    for (const move of line.moves) {
      if (positionKey(board.fen()) === position && move === san) return true;
      board.move(move);
    }
    return false;
  });
}

/** Classify a proposed move without leaving a change on the caller's board. */
export function classify(
  chess: Chess,
  move: MoveInput,
  opening: Opening,
  expected: string | undefined,
): Feedback {
  const position = positionKey(chess.fen());
  let san: string;
  try {
    san = chess.move(move).san;
  } catch {
    return {
      kind: 'illegal',
      title: '这一步不合法',
      text: '请检查子力走法、阻挡和王的安全。',
    };
  }
  chess.undo();

  const match = trapPositions.find(
    (entry) => entry.position === position && entry.trap.bad === san,
  );
  if (match) {
    return {
      kind: 'trap',
      title: '小心，经典陷阱',
      text: match.trap.text,
      trap: match.trap,
      san,
    };
  }
  if (san === expected) return { kind: 'book', title: '符合经典变化', san };

  const alternative = isAlternativeLine(position, san, opening);
  return {
    kind: 'deviation',
    title: alternative ? '这是另一条已收录变化' : '偏离本次训练变化',
    text: alternative
      ? '这步在开局库中，但不属于本次选定路线。请切换对应变化练习，或重试当前目标走法。'
      : '这是合法走法，但未匹配本次课程。不在库中不等于坏棋；请结合下方 Stockfish 评价判断质量。本次尝试未落子，请重试本变化的走法。',
    san,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_DELAY_MS = 10 * 60 * 1000;
const MAX_REVIEW_DAYS = 30;

export function nextReview(
  previous: Partial<ReviewSchedule> | undefined,
  success: boolean,
  now = Date.now(),
): ReviewSchedule {
  const days = success
    ? Math.min(MAX_REVIEW_DAYS, previous?.days ? previous.days * 2 : 1)
    : 0;
  return {
    days,
    due: now + (success ? days * DAY_MS : RETRY_DELAY_MS),
    attempts: (previous?.attempts ?? 0) + 1,
  };
}

/** Validate authored course data, including the illustrative mating continuations. */
export function validateLibrary(): true {
  for (const opening of openings) {
    for (const line of opening.lines) {
      const board = new Chess();
      line.moves.forEach((move) => board.move(move));
    }
  }
  for (const trap of traps) {
    const board = new Chess();
    trap.setup.forEach((move) => board.move(move));
    board.move(trap.safe);
    board.undo();
    board.move(trap.bad);
    trap.punish.forEach((move) => board.move(move));
    if (!board.isCheckmate())
      throw new Error(`${trap.id}: expected a mating continuation`);
  }
  return true;
}

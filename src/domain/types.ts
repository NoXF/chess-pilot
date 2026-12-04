import type { Color, Square } from 'chess.js';

export interface OpeningLine {
  name: string;
  moves: string[];
  idea: string;
}

export interface Opening {
  id: string;
  name: string;
  en: string;
  eco: string;
  side: Color;
  icon: string;
  level: string;
  description: string;
  plan: string;
  lines: OpeningLine[];
}

export interface Trap {
  id: string;
  opening: string;
  name: string;
  side: Color;
  setup: string[];
  bad: string;
  safe: string;
  punish: string[];
  text: string;
}

export type MoveInput =
  | string
  | {
      from: Square;
      to: Square;
      promotion?: string;
    };

interface FeedbackText {
  title: string;
  text?: string;
}

export type Feedback = FeedbackText &
  (
    | { kind: 'illegal'; san?: never; trap?: never }
    | { kind: 'book' | 'deviation'; san: string; trap?: never }
    | { kind: 'trap'; san: string; trap: Trap }
  );

export interface ReviewSchedule {
  days: number;
  due: number;
  attempts: number;
}

export interface Mistake {
  id: string;
  opening: string;
  lineIndex: number;
  fen: string;
  expected: string;
  san: string;
  side: Color;
  trapId?: string;
}

export interface LearningStats {
  attempts: number;
  correct: number;
  sessions: number;
  reviews: Record<string, ReviewSchedule>;
  mistakes: Mistake[];
}

export type Page = 'train' | 'traps' | 'review' | 'stats' | 'analysis';
export type TrainingMode = 'learn' | 'test';

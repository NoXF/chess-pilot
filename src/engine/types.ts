import type { Color } from 'chess.js';

/** All displayed scores use White's perspective, regardless of board orientation. */
export type EngineScore =
  | { type: 'cp'; value: number }
  | { type: 'mate'; value: number; winner: Color };

export interface PositionAnalysis {
  fen: string;
  score: EngineScore;
  depth: number;
  bestMove: string | null;
  variation: string[];
}

export interface MoveAttempt {
  beforeFen: string;
  afterFen: string;
  san: string;
  uci: string;
  mover: Color;
  accepted: boolean;
}

export interface MoveAssessment {
  label: string;
  severity: 'good' | 'warning' | 'bad';
  loss: number | null;
}

export interface MoveAnalysis {
  attempt: MoveAttempt;
  before: PositionAnalysis;
  after: PositionAnalysis;
  assessment: MoveAssessment;
}

export interface AnalysisState {
  status: 'loading' | 'ready' | 'error' | 'disabled';
  current?: PositionAnalysis;
  move?: MoveAnalysis;
  error?: string;
}

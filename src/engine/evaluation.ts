import { Chess } from 'chess.js';
import type { Color } from 'chess.js';
import type { EngineScore, MoveAssessment, PositionAnalysis } from './types.js';

/** Parse only exact main-line scores; bounds are not suitable for move-loss estimates. */
export function parseInfo(line: string, fen: string): PositionAnalysis | null {
  if (!line.startsWith('info ') || /\b(lowerbound|upperbound)\b/.test(line)) return null;
  const multipv = line.match(/\bmultipv (\d+)/);
  if (multipv && multipv[1] !== '1') return null;
  const scoreMatch = line.match(/\bscore (cp|mate) (-?\d+)/);
  const depth = line.match(/\bdepth (\d+)/);
  if (!scoreMatch || !depth) return null;
  const side = fen.split(' ')[1] as Color;
  const raw = Number(scoreMatch[2]);
  const value = raw * (side === 'w' ? 1 : -1);
  const score: EngineScore =
    scoreMatch[1] === 'cp'
      ? { type: 'cp', value }
      : { type: 'mate', value, winner: raw > 0 ? side : side === 'w' ? 'b' : 'w' };
  const variation =
    line
      .match(/\bpv (.+)/)?.[1]
      .trim()
      .split(/\s+/) ?? [];
  return {
    fen,
    score,
    depth: Number(depth[1]),
    bestMove: variation[0] ?? null,
    variation,
  };
}

export function terminalAnalysis(fen: string): PositionAnalysis | null {
  const board = new Chess(fen);
  if (!board.isGameOver()) return null;
  const score: EngineScore = board.isCheckmate()
    ? { type: 'mate', value: 0, winner: board.turn() === 'w' ? 'b' : 'w' }
    : { type: 'cp', value: 0 };
  return { fen, score, depth: 0, bestMove: null, variation: [] };
}

export function assessMove(
  before: PositionAnalysis,
  after: PositionAnalysis,
  mover: Color,
  played: string,
): MoveAssessment {
  const winningBefore = before.score.type === 'mate' && before.score.winner === mover;
  const winningAfter = after.score.type === 'mate' && after.score.winner === mover;
  const losingBefore = before.score.type === 'mate' && before.score.winner !== mover;
  const losingAfter = after.score.type === 'mate' && after.score.winner !== mover;
  if (losingAfter && !losingBefore)
    return { label: '严重失误 · 允许强制将杀', severity: 'bad', loss: null };
  if (winningBefore && !winningAfter)
    return { label: '错过强制将杀', severity: 'bad', loss: null };
  if (winningAfter) return { label: '保持强制将杀', severity: 'good', loss: null };
  if (losingAfter) return { label: '局面仍被强制将杀', severity: 'warning', loss: null };
  if (before.score.type !== 'cp' || after.score.type !== 'cp') {
    return { label: '脱离将杀线', severity: 'good', loss: null };
  }
  // Separate bounded searches can disagree slightly. Never report a negative loss.
  const loss =
    played === before.bestMove
      ? 0
      : Math.max(0, (before.score.value - after.score.value) * (mover === 'w' ? 1 : -1));
  if (loss >= 200) return { label: '严重失误', severity: 'bad', loss };
  if (loss >= 100) return { label: '失误', severity: 'bad', loss };
  if (loss >= 50) return { label: '不精确', severity: 'warning', loss };
  return {
    label: played === before.bestMove ? '引擎首选' : '合理走法',
    severity: 'good',
    loss,
  };
}

export function formatScore(score: EngineScore): string {
  if (score.type === 'mate')
    return score.value === 0
      ? `${score.winner === 'w' ? '白' : '黑'}方将杀`
      : `${score.winner === 'w' ? '+' : '−'}M${Math.abs(score.value)}`;
  return `${score.value >= 0 ? '+' : ''}${(score.value / 100).toFixed(2)}`;
}

export function advantage(score: EngineScore): string {
  if (score.type === 'mate') return `${score.winner === 'w' ? '白' : '黑'}方有强制将杀`;
  const amount = Math.abs(score.value);
  if (amount < 50) return '局面大致均衡';
  return `${score.value > 0 ? '白' : '黑'}方${amount < 150 ? '稍优' : amount < 300 ? '明显占优' : '优势很大'}`;
}

/** Convert engine UCI notation to legal SAN, including castling and promotions. */
export function variationSan(fen: string, moves: string[]): string[] {
  const board = new Chess(fen);
  const result: string[] = [];
  for (const move of moves) {
    try {
      result.push(board.move(move).san);
    } catch {
      break;
    }
  }
  return result;
}

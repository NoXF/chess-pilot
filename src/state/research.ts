import { Chess, SQUARES, validateFen } from 'chess.js';
import type { Color, PieceSymbol, Square } from 'chess.js';

export function validatePosition(fen: string): string | null {
  if (!validateFen(fen).ok)
    return 'FEN 无效：请检查六个字段、双方国王、兵的位置及回合信息';
  const board = new Chess(fen);
  const previousSide = board.turn() === 'w' ? 'b' : 'w';
  const previousKing = SQUARES.find((square) => {
    const piece = board.get(square);
    return piece?.type === 'k' && piece.color === previousSide;
  });
  if (previousKing && board.isAttacked(previousKing, board.turn()))
    return '无效局面：非行棋方的王处于被将军状态（或两王相邻）';
  const rights = fen.split(' ')[2];
  for (const [right, kingSquare, rookSquare, color] of [
    ['K', 'e1', 'h1', 'w'],
    ['Q', 'e1', 'a1', 'w'],
    ['k', 'e8', 'h8', 'b'],
    ['q', 'e8', 'a8', 'b'],
  ] as const) {
    if (!rights.includes(right)) continue;
    const king = board.get(kingSquare),
      rook = board.get(rookSquare);
    if (
      king?.type !== 'k' ||
      king.color !== color ||
      rook?.type !== 'r' ||
      rook.color !== color
    )
      return '易位权与王、车的位置不符';
  }
  return null;
}

/** Editing may be incomplete; only a validated draft can become the analysis position. */
export class PositionEditor {
  board: Chess;
  turn: Color;
  piece: { color: Color; type: PieceSymbol } | null = { color: 'w', type: 'q' };

  constructor(fen: string) {
    this.board = new Chess(fen);
    this.turn = this.board.turn();
  }

  place(square: Square): void {
    this.board.remove(square);
    if (!this.piece) return;
    if (this.piece.type === 'k') {
      for (const source of SQUARES) {
        const piece = this.board.get(source);
        if (piece?.type === 'k' && piece.color === this.piece.color)
          this.board.remove(source);
      }
    }
    this.board.put(this.piece, square);
  }

  get fen(): string {
    // Manual placement cannot infer history. Castling and en passant are set via FEN import.
    return `${this.board.fen().split(' ')[0]} ${this.turn} - - 0 1`;
  }
}

export function lichessUrl(fen: string): string {
  return `https://lichess.org/analysis/standard/${encodeURIComponent(fen.replaceAll(' ', '_'))}#explorer`;
}

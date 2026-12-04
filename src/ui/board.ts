import type { Color, PieceSymbol, Square } from 'chess.js';
import type { TrainingSession } from '../state/session.js';

const PIECES: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};
const PIECE_NAMES: Record<PieceSymbol, string> = {
  k: '王',
  q: '后',
  r: '车',
  b: '象',
  n: '马',
  p: '兵',
};

export function renderBoard(session: TrainingSession): string {
  const { selected, flipped } = session;
  const game = session.editor?.board ?? session.game;
  const files = [...'abcdefgh'];
  const ranks = [8, 7, 6, 5, 4, 3, 2, 1];
  if (flipped) {
    files.reverse();
    ranks.reverse();
  }

  const targets = selected
    ? game.moves({ square: selected, verbose: true }).map((move) => move.to)
    : [];
  const last = game.history({ verbose: true }).at(-1);
  const squares = ranks.flatMap((rank, rankIndex) =>
    files.map((file, fileIndex) => {
      const square = `${file}${rank}` as Square;
      const piece = game.get(square);
      const classes = [
        'square',
        (file.charCodeAt(0) + rank) % 2 ? 'light' : 'dark',
        selected === square ? 'selected' : '',
        last && (last.from === square || last.to === square) ? 'last' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const label = piece
        ? `${square} ${piece.color === 'w' ? '白' : '黑'}${PIECE_NAMES[piece.type]}`
        : square;

      return /* HTML */ `
        <button class="${classes}" data-square="${square}" aria-label="${label}">
          ${fileIndex === 0 ? `<span class="rank">${rank}</span>` : ''}
          ${piece
            ? `<span class="piece ${piece.color}">${PIECES[piece.color][piece.type]}</span>`
            : ''}
          ${targets.includes(square) ? '<i class="legal"></i>' : ''}
          ${rankIndex === 7 ? `<span class="file">${file}</span>` : ''}
        </button>
      `;
    }),
  );

  return /* HTML */ `
    <div class="board" role="group" aria-label="国际象棋棋盘">${squares.join('')}</div>
  `;
}

export function renderMoveRows(session: TrainingSession): string {
  const rows = new Map<string, Record<Color, string>>();
  for (const move of session.game.history({ verbose: true })) {
    // Read the real fullmove number, including reviews starting from a black-to-move FEN.
    const number = move.before.split(' ')[5];
    const row = rows.get(number) ?? { w: '—', b: '—' };
    row[move.color] = move.san;
    rows.set(number, row);
  }
  return [...rows]
    .map(
      ([number, move]) => /* HTML */ `
        <div>
          <span>${number}.</span>
          <b>${move.w}</b>
          <b>${move.b}</b>
        </div>
      `,
    )
    .join('');
}

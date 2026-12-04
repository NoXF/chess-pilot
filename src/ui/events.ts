import { lichessUrl } from '../state/research.js';
import { SQUARES, DEFAULT_POSITION } from 'chess.js';
import type { Square, Color, PieceSymbol } from 'chess.js';
import type { TrainingSession } from '../state/session.js';

const isSquare = (value: string): value is Square => SQUARES.includes(value as Square);

function selectSquare(session: TrainingSession, square: Square): void {
  if (session.editor) {
    session.editor.place(square);
    return;
  }
  if (session.done && !session.freeMode) return;
  if (session.selected) {
    const options = session.game
      .moves({ square: session.selected, verbose: true })
      .filter((move) => move.to === square);
    if (options.length) {
      let promotion = 'q';
      if (options.some((move) => move.promotion)) {
        const choice = window.prompt('升变为：q 后 / r 车 / b 象 / n 马', 'q');
        if (!choice || !['q', 'r', 'b', 'n'].includes(choice)) return;
        promotion = choice;
      }
      session.play({ from: session.selected, to: square, promotion });
      return;
    }
  }
  session.selected =
    session.game.get(square)?.color ===
    (session.freeMode ? session.game.turn() : session.side)
      ? square
      : null;
}

function exportPgn(session: TrainingSession): void {
  session.game.header(
    'Event',
    session.freeMode ? 'Chess Pilot research' : 'Chess Pilot training',
    'Opening',
    session.freeMode ? 'Custom position' : session.opening.name,
    'Result',
    '*',
  );
  const blob = new Blob([session.game.pgn()], { type: 'application/x-chess-pgn' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${session.freeMode ? 'research' : session.opening.id}.pgn`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** One delegated listener survives rerenders; no per-button event rebinding. */
export function bindEvents(
  root: HTMLElement,
  session: TrainingSession,
  render: () => void,
): void {
  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button');
    if (!button || !root.contains(button)) return;
    const data = button.dataset;
    session.persistResearch();

    if (data.sectionToggle) {
      if (session.expandedSections.has(data.sectionToggle))
        session.expandedSections.delete(data.sectionToggle);
      else session.expandedSections.add(data.sectionToggle);
    } else if (
      data.page &&
      ['train', 'traps', 'review', 'stats', 'analysis'].includes(data.page)
    ) {
      if (data.page === 'analysis') {
        if (!session.freeMode && !session.restoreResearch()) session.startResearch();
        session.page = 'analysis';
      } else {
        if (session.freeMode && data.page === 'train')
          session.selectOpening(session.opening.id);
        session.page = data.page as typeof session.page;
      }
    } else if (data.deleteVariation !== undefined) {
      session.deleteResearchVariation(Number(data.deleteVariation));
    } else if (button.id === 'undo-variation-deletion') {
      session.undoVariationDeletion();
    } else if (data.researchNode !== undefined) {
      session.seekResearch(Number(data.researchNode));
    } else if (data.loadResearch) {
      const saved = session.researchStore.saved.find(
        (item) => item.id === data.loadResearch,
      );
      if (saved) session.restoreResearch(saved.position);
    } else if (data.renameResearch) {
      const saved = session.researchStore.saved.find(
        (item) => item.id === data.renameResearch,
      );
      const name = window.prompt('研究名称', saved?.position.name ?? '');
      if (name) session.researchStore.rename(data.renameResearch, name);
    } else if (data.deleteResearch) {
      if (window.confirm('删除这个研究存档？当前棋盘仍会保留。'))
        session.researchStore.remove(data.deleteResearch);
    } else if (data.editorPiece && session.editor) {
      session.editor.piece =
        data.editorPiece === 'erase'
          ? null
          : {
              color: data.editorPiece[0] as Color,
              type: data.editorPiece[1] as PieceSymbol,
            };
    } else if (data.side === 'w' || data.side === 'b') {
      session.selectSide(data.side);
    } else if (data.opening) {
      session.selectOpening(data.opening);
    } else if (data.square && isSquare(data.square)) {
      selectSquare(session, data.square);
    } else if (data.mode === 'learn' || data.mode === 'test') {
      session.mode = data.mode;
      session.hint = false;
    } else if (data.trap) {
      session.startTrap(data.trap);
    } else if (data.review !== undefined) {
      session.startReview(Number(data.review));
    } else if (data.course) {
      const [id, index] = data.course.split(':');
      session.selectOpening(id, Number(index));
    } else {
      switch (button.id) {
        case 'save-research':
          session.saveResearch();
          break;
        case 'new-research':
          session.researchName = '未命名研究';
          session.importPosition(DEFAULT_POSITION);
          break;
        case 'undo-research':
          session.undoResearch();
          break;
        case 'edit-position':
          session.beginEditing();
          break;
        case 'clear-position':
          session.editor?.board.clear();
          break;
        case 'cancel-editor':
          session.editor = null;
          session.researchError = null;
          session.analysisRevision++;
          break;
        case 'apply-position':
          if (session.editor) session.importPosition(session.editor.fen);
          break;
        case 'import-fen':
          session.importPosition(
            root.querySelector<HTMLTextAreaElement>('#fen-input')?.value ?? '',
          );
          break;
        case 'toggle-engine':
          session.toggleEngine();
          break;
        case 'retry-engine':
          session.analysisRevision++;
          break;
        case 'flip':
          session.flipped = !session.flipped;
          break;
        case 'restart':
          session.restart();
          break;
        case 'hint':
          session.hint = !session.hint;
          break;
        case 'next':
          session.nextLine();
          break;
        case 'export':
          exportPgn(session);
          return;
        case 'explore':
          window.open(lichessUrl(session.game.fen()), '_blank', 'noopener,noreferrer');
          return;
        default:
          return;
      }
    }
    render();
  });

  root.addEventListener('input', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.id === 'research-name') {
      session.researchName = event.target.value.slice(0, 120);
      session.persistResearch();
    }
  });

  root.addEventListener('change', (event) => {
    if (
      event.target instanceof HTMLSelectElement &&
      event.target.id === 'editor-turn' &&
      session.editor
    ) {
      session.editor.turn = event.target.value === 'b' ? 'b' : 'w';
      render();
      return;
    }
    if (event.target instanceof HTMLSelectElement && event.target.id === 'variation') {
      session.selectLine(Number(event.target.value));
      render();
    }
  });
}

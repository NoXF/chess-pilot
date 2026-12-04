import { Chess } from 'chess.js';
import type { TrainingSession } from '../state/session.js';
import { escapeHtml } from './html.js';

export function renderReplay(session: TrainingSession): string {
  const tree = session.researchTree;
  const next = tree.children(tree.cursor)[0];
  let end = tree.cursor;
  while (tree.children(end).length) end = tree.children(end)[0];
  const rows: {
    number: number;
    branch: number;
    alternative: boolean;
    white?: number;
    black?: number;
  }[] = [];
  const pending = [{ id: 0, branch: 0, fen: tree.startFen, alternative: false }];
  while (pending.length) {
    const { id, branch, fen, alternative } = pending.pop()!;
    const board = new Chess(fen);
    if (id) {
      const number = board.moveNumber();
      const previous = rows.at(-1);
      // Pair only a white move and its own original black reply, never across branches.
      if (
        board.turn() === 'b' &&
        !alternative &&
        previous?.white === tree.parent(id) &&
        previous.branch === branch &&
        previous.number === number
      ) {
        previous.black = id;
      } else {
        rows.push({
          number,
          branch,
          alternative,
          [board.turn() === 'w' ? 'white' : 'black']: id,
        });
      }
      board.move(tree.nodes[id - 1].san);
    }
    const children = tree.children(id);
    for (let index = children.length - 1; index >= 0; index--) {
      pending.push({
        id: children[index],
        branch: branch + (index > 0 ? 1 : 0),
        fen: board.fen(),
        alternative: index > 0,
      });
    }
  }
  const moveButton = (
    id: number | undefined,
    number: number,
    side: 'white' | 'black',
  ): string => {
    if (id === undefined) return '<span class="replay-empty">—</span>';
    const san = tree.nodes[id - 1].san;
    const label = `${number}${side === 'white' ? '.' : '…'} ${san}`;
    return `<button data-research-node="${id}" aria-label="${escapeHtml(label)}" aria-current="${tree.cursor === id ? 'step' : 'false'}">${escapeHtml(san)}</button>`;
  };
  const moveRows = rows
    .map(
      (
        row,
      ) => `<div class="replay-row" style="margin-left:${Math.min(row.branch, 6) * 12}px">
    ${row.alternative ? `<div class="branch-label">另一变化 <button data-delete-variation="${row.white ?? row.black}" aria-label="删除 ${row.number}${row.white ? '.' : '…'} ${escapeHtml(tree.nodes[(row.white ?? row.black)! - 1].san)} 变化">删除变化</button></div>` : ''}
    <span class="replay-number">${row.number}.</span>
    ${moveButton(row.white, row.number, 'white')}
    ${moveButton(row.black, row.number, 'black')}
  </div>`,
    )
    .join('');
  return `<section class="panel-section replay" aria-label="棋谱回放">
    <h3>棋谱回放与变化</h3>
    <p>点击走法查看该步之后的局面并重新分析。回到历史位置试走会保留原走法；缩进标记其他变化。</p>
    <div class="research-actions">
      <button data-research-node="0" ${tree.cursor === 0 ? 'disabled' : ''}>起点</button>
      <button data-research-node="${tree.parent()}" ${tree.cursor === 0 ? 'disabled' : ''}>上一步</button>
      <button data-research-node="${next ?? tree.cursor}" ${next === undefined ? 'disabled' : ''}>下一步</button>
      <button data-research-node="${end}" ${end === tree.cursor ? 'disabled' : ''}>本线末尾</button>
    </div>
    <div class="research-actions">
      <button data-delete-variation="${tree.cursor}" ${tree.cursor === 0 ? 'disabled' : ''}>删除当前走法及后续</button>
      ${session.deletedVariation ? '<button id="undo-variation-deletion">撤销删除</button>' : ''}
    </div>
    <p class="scope">删除包含该步的所有后续分支，可在继续走棋、切换研究或刷新前撤销。命名存档中的副本不受影响。</p>
    <p class="scope">下一步沿该局面的原走法前进；点击另一变化可切换分支。PGN 导出当前路径，所有变化随本地存档保存。</p>
    <div class="replay-list">
      <button data-research-node="0" aria-current="${tree.cursor === 0 ? 'step' : 'false'}">起始局面</button>
      ${moveRows}
    </div>
  </section>`;
}

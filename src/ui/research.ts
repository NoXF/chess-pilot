import { mobileSectionStart, mobileSectionEnd } from './mobile-section.js';
import { renderReplay } from './replay.js';
import type { TrainingSession } from '../state/session.js';
import { lichessUrl } from '../state/research.js';
import { renderBoard } from './board.js';
import { renderEngine } from './engine.js';
import { escapeHtml } from './html.js';

function renderEditor(session: TrainingSession): string {
  const editor = session.editor!;
  const pieces = [
    ['k', '王'],
    ['q', '后'],
    ['r', '车'],
    ['b', '象'],
    ['n', '马'],
    ['p', '兵'],
  ];
  const selected = editor.piece ? editor.piece.color + editor.piece.type : 'erase';
  return /* HTML */ `
    <h2>摆棋</h2>
    <p>选择棋子后点击棋盘放置。选择“擦除”可移除棋子；再次放置同色国王会移动该王。</p>
    <div class="piece-palette">
      ${['w', 'b']
        .flatMap((color) =>
          pieces.map(
            ([type, name]) => /* HTML */ `
              <button
                data-editor-piece="${color}${type}"
                aria-pressed="${selected === color + type}"
              >
                ${color === 'w' ? '白' : '黑'}${name}
              </button>
            `,
          ),
        )
        .join('')}
      <button data-editor-piece="erase" aria-pressed="${selected === 'erase'}">
        擦除
      </button>
    </div>
    <label for="editor-turn">轮到哪方走棋</label>
    <select id="editor-turn">
      <option value="w" ${editor.turn === 'w' ? 'selected' : ''}>白方</option>
      <option value="b" ${editor.turn === 'b' ? 'selected' : ''}>黑方</option>
    </select>
    <p>手动摆棋默认无易位权、无吃过路兵权；需要保留历史权限时请导入完整 FEN。</p>
    <div class="research-actions">
      <button id="clear-position">清空棋盘</button>
      <button id="cancel-editor">取消摆棋</button>
      <button id="apply-position" class="primary">应用局面</button>
    </div>
  `;
}

export function renderResearch(session: TrainingSession): string {
  const { game, editor } = session;
  const status = editor
    ? '摆棋模式 · 点击格子放置或移除棋子'
    : game.isCheckmate()
      ? '将杀 · 对局结束'
      : game.isDraw()
        ? '和棋局面'
        : `轮到${game.turn() === 'w' ? '白' : '黑'}方${game.isCheck() ? ' · 将军' : ''}`;
  return /* HTML */ `
    <div class="workspace research-workspace">
      <section class="play-area">
        ${mobileSectionStart(session, 'library', '命名与研究存档')}
        <section class="research-library" aria-label="本地研究存档">
          <label for="research-name">研究名称</label>
          <input
            id="research-name"
            maxlength="120"
            value="${escapeHtml(session.researchName)}"
            placeholder="例如：西西里龙式残局"
          />
          <button id="save-research">保存为新存档</button>
          <p role="status">
            ${session.researchStore.unavailable
              ? '本地保存失败，请导出 PGN 或复制 FEN 备份。'
              : '当前研究自动保存在此浏览器，刷新可继续。存档保存为独立副本。'}
          </p>
          <details>
            <summary>我的研究存档（${session.researchStore.saved.length}）</summary>
            ${session.researchStore.saved
              .map(
                (item) => `<div class="saved-research">
              <strong>${escapeHtml(item.position.name || '未命名研究')}</strong>
              <span>${item.position.moves.length} 步 · ${new Date(item.updatedAt).toLocaleString('zh-CN')}</span>
              <div class="research-actions">
                <button data-load-research="${escapeHtml(item.id)}">打开</button>
                <button data-rename-research="${escapeHtml(item.id)}">重命名</button>
                <button data-delete-research="${escapeHtml(item.id)}">删除</button>
              </div></div>`,
              )
              .join('') || '<p>还没有存档，命名后点击“保存为新存档”。</p>'}
          </details>
        </section>
        ${mobileSectionEnd}
        <div class="research-board">
          <div class="research-actions">
            <button id="new-research">初始局面</button>
            <button id="undo-research" ${editor ? 'disabled' : ''}>悔棋</button>
            <button id="edit-position" ${editor ? 'disabled' : ''}>手动摆棋</button>
          </div>
          ${renderBoard(session)}
          <div class="board-bottom">
            <span>${status}</span>
            <button id="flip">翻转</button>
          </div>
        </div>
        ${session.researchError
          ? `<p class="research-error" role="alert">${escapeHtml(session.researchError)}</p>`
          : ''}
        ${mobileSectionStart(session, 'position-tools', 'FEN、导出与 Lichess')}
        <p>
          双方自由走棋，无自动对手，不计入开局训练统计。也可从训练局面切换到这里继续探索。
        </p>
        <label for="fen-input">
          ${editor ? '摆棋草稿 FEN' : '当前局面 FEN（可复制或替换导入）'}
        </label>
        <textarea id="fen-input" rows="3" spellcheck="false">
${escapeHtml(editor?.fen ?? game.fen())}</textarea
        >
        <div class="research-actions">
          <button id="import-fen">导入 FEN</button>
          <button id="export" ${editor ? 'disabled' : ''}>导出 PGN</button>
        </div>
        ${!editor
          ? /* HTML */ `
              <a
                class="explorer-link"
                href="${lichessUrl(game.fen())}"
                target="_blank"
                rel="noreferrer"
              >
                在 Lichess 查看此局面与对局数据
              </a>
              <p class="scope">
                打开后选择开局库中的 Lichess
                数据集，可筛选分数和用时，并查看走法频率、胜和负与示例对局。自定义局面可能没有历史对局。
              </p>
            `
          : ''}
        ${mobileSectionEnd}
      </section>
      <aside class="coach">
        ${editor
          ? `<section class="research-editor">${renderEditor(session)}</section>`
          : renderEngine(session)}
        ${!editor ? renderReplay(session) : ''}
      </aside>
    </div>
  `;
}

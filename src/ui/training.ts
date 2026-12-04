import { mobileSectionStart, mobileSectionEnd } from './mobile-section.js';
import { renderEngine } from './engine.js';
import { openings } from '../domain/openings.js';
import type { TrainingSession } from '../state/session.js';
import { icon } from './icons.js';
import { renderBoard, renderMoveRows } from './board.js';
export function renderOpeningPicker(session: TrainingSession): string {
  const { side, opening } = session;

  return /* HTML */ `
    <div class="opening-list">
      ${openings
        .filter((candidate) => candidate.side === side)
        .map(
          (candidate) => /* HTML */ `
            <button
              data-opening="${candidate.id}"
              class="opening ${opening.id === candidate.id ? 'chosen' : ''}"
            >
              <div>
                <strong>${candidate.name}</strong>
                <small>${candidate.en}</small>
              </div>
            </button>
          `,
        )
        .join('')}
    </div>
  `;
}
export function renderCoach(session: TrainingSession): string {
  const { opening, lineIndex, game, mode, feedback, hint, done, trap, reviewItem } =
    session;
  const moves = game.history();
  const progress = session.progress;

  return /* HTML */ `
    <aside class="coach">
      <div class="coach-title">
        <span>训练面板</span>
        <span class="pill">
          ${trap ? '陷阱专项' : mode === 'learn' ? '学习模式' : '记忆模式'}
        </span>
      </div>
      <h2>${trap ? trap.name : opening.name}</h2>
      <p class="description">${opening.description}</p>
      <label class="label" for="variation">当前变化</label>
      <select id="variation" ${trap || reviewItem ? 'disabled' : ''}>
        ${opening.lines
          .map(
            (line, index) => /* HTML */ `
              <option value="${index}" ${index === lineIndex ? 'selected' : ''}>
                ${line.name}
              </option>
            `,
          )
          .join('')}
      </select>
      <div class="mode-tabs">
        <button data-mode="learn" class="${mode === 'learn' ? 'chosen' : ''}">
          学习 · 显示引导
        </button>
        <button data-mode="test" class="${mode === 'test' ? 'chosen' : ''}">
          记忆 · 隐藏引导
        </button>
      </div>
      <div class="progress-label">
        <span>本轮进度</span>
        <b>${progress}%</b>
      </div>
      <div class="progress"><i style="transform:scaleX(${progress / 100})"></i></div>
      <div class="feedback ${feedback?.kind || 'ready'}" role="status" aria-live="polite">
        <div class="feedback-icon">
          ${icon(
            done || feedback?.kind === 'book'
              ? 'check'
              : feedback?.kind === 'trap' || feedback?.kind === 'deviation'
                ? 'trap'
                : 'book',
          )}
        </div>
        <strong>${done ? '本轮训练完成' : feedback?.title || '开始本轮训练'}</strong>
        <p>
          ${feedback?.text ||
          '点击棋子，再点击目标格。训练对手会自动回应；每一步都能获得课程反馈。'}
        </p>
        ${!done && (hint || mode === 'learn')
          ? `<div class="hint">目标走法 <b>${session.expected}</b></div>`
          : ''}${done ? '<button id="next" class="primary">练习下一条变化</button>' : ''}
      </div>
      ${renderEngine(session)}
      <div class="panel-section">
        <h3>
          走子记录
          <small>${moves.length} 半回合</small>
        </h3>
        <div class="moves">
          ${moves.length
            ? renderMoveRows(session)
            : '<p class="empty">棋盘已就绪，走出第一步。</p>'}
        </div>
      </div>
      <div class="plan">
        <span>本变化的关键计划</span>
        <p>
          ${mode === 'test' && !done && !hint
            ? '先独立回忆，完成后查看计划。'
            : trap
              ? trap.text
              : session.line.idea}
        </p>
      </div>
      <p class="scope">
        评价依据：内置课程与已收录陷阱。
        <br />
        课程匹配与 Stockfish 评价独立，偏离变化不等于坏棋。
      </p>
    </aside>
  `;
}
export function renderTraining(session: TrainingSession): string {
  const { side, opening, hint, done, trap, reviewItem } = session;

  return /* HTML */ `
    <div class="workspace training-workspace">
      <section class="play-area">
        ${mobileSectionStart(session, 'opening-picker', `开局设置 · ${opening.name}`)}
        <div class="section-heading">
          <div class="tabs">
            <button data-side="w" class="${side === 'w' ? 'chosen' : ''}">
              <i class="side-piece white" aria-hidden="true"></i>
              执白训练
            </button>
            <button data-side="b" class="${side === 'b' ? 'chosen' : ''}">
              <i class="side-piece black" aria-hidden="true"></i>
              执黑训练
            </button>
          </div>
          <span class="subtle">
            ${reviewItem ? '错题回顾' : trap ? '陷阱专项' : '选择你的开局'}
          </span>
        </div>
        ${renderOpeningPicker(session)} ${mobileSectionEnd}
        <div class="board-top">
          <i
            class="side-piece ${side === 'w' ? 'black' : 'white'}"
            aria-hidden="true"
          ></i>
          <div>
            <strong>训练对手</strong>
            <small>自动演练 · 经典变化</small>
          </div>
          <span class="eco">${opening.eco}</span>
        </div>
        ${renderBoard(session)}
        <div class="board-bottom">
          <span>
            <i class="turn-dot"></i>
            ${done
              ? '本次训练已完成'
              : `轮到${side === 'w' ? '白' : '黑'}方 · 请选择棋子走棋`}
          </span>
          <button id="flip" title="翻转棋盘">${icon('flip')} 翻转</button>
        </div>
        <div class="board-controls">
          <button id="restart">${icon('reset')} 重练</button>
          <button id="hint">${icon('hint')} ${hint ? '收起提示' : '提示'}</button>
          <button id="export">${icon('download')} 导出 PGN</button>
        </div>
      </section>
      ${renderCoach(session)}
    </div>
    <section class="bottom-note">
      <div>
        <strong>局面分析</strong>
        <p>在分析棋盘中探索当前局面的其他走法</p>
      </div>
      <button id="explore">打开 Lichess 分析</button>
    </section>
  `;
}

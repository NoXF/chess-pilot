import type { TrainingSession } from '../state/session.js';
import { advantage, formatScore, variationSan } from '../engine/evaluation.js';
import type { PositionAnalysis } from '../engine/types.js';
import { escapeHtml } from './html.js';

function recommendation(position: PositionAnalysis): string {
  return position.bestMove
    ? (variationSan(position.fen, [position.bestMove])[0] ?? '—')
    : '无合法走法';
}

export function renderEngine(session: TrainingSession): string {
  const header = `<div class="engine-heading"><h3>Stockfish 19 <small>本地 · Lite</small></h3>
    <button id="toggle-engine" role="switch" aria-label="Stockfish 分析" aria-checked="${session.engineEnabled}">${session.engineEnabled ? '关闭分析' : '开启分析'}</button></div>`;
  if (!session.engineEnabled || session.analysis.status === 'disabled')
    return `<section class="engine-panel" aria-label="Stockfish 分析">${header}<p class="engine-note">分析已关闭，评分与推荐已隐藏，后台计算已停止。</p></section>`;
  const analysis = session.analysis;
  const hideHints =
    !session.freeMode && session.mode === 'test' && !session.hint && !session.done;
  let content: string;
  if (analysis.status === 'loading') {
    content = '<p>正在分析局面与走法，可继续走棋…</p>';
  } else if (analysis.status === 'error') {
    content = /* HTML */ `
      <p>${escapeHtml(analysis.error ?? '分析失败')}</p>
      <button id="retry-engine">重试分析</button>
    `;
  } else {
    const current = analysis.current!;
    const move = analysis.move;
    content = /* HTML */ `
      <div class="engine-score">
        <span>当前棋盘</span>
        <strong>${formatScore(current.score)}</strong>
      </div>
      <p class="engine-advantage">${advantage(current.score)} · 深度 ${current.depth}</p>
      ${hideHints
        ? '<p>记忆模式隐藏推荐；点击“提示”可查看</p>'
        : /* HTML */ `
            <p class="engine-recommendation">
              当前${session.game.turn() === 'w' ? '白' : '黑'}方推荐：
              <b class="notation">${recommendation(current)}</b>
            </p>
            <p class="engine-pv">
              ${variationSan(current.fen, current.variation.slice(0, 6)).join(' · ')}
            </p>
          `}
      ${move
        ? /* HTML */ `
            <div class="move-assessment ${move.assessment.severity}">
              <strong>${move.attempt.san} · ${move.assessment.label}</strong>
              <p>
                ${move.attempt.accepted
                  ? '你的走法落子前后（不含对手应手）'
                  : '尝试走法的模拟结果，棋盘未落子'}
              </p>
              <p>
                ${formatScore(move.before.score)} → ${formatScore(move.after.score)}
                ${move.assessment.loss !== null
                  ? ` · 损失 ${(move.assessment.loss / 100).toFixed(2)} 兵`
                  : ''}
              </p>
              ${hideHints
                ? ''
                : `<p>该步落子前推荐：<b class="notation">${recommendation(move.before)}</b></p>`}
              <small>前后搜索深度 ${move.before.depth} / ${move.after.depth}</small>
            </div>
          `
        : ''}
    `;
  }
  return /* HTML */ `
    <section
      class="engine-panel ${session.expandedSections.has('engine') ? 'expanded' : ''}"
      aria-label="Stockfish 分析"
      aria-live="polite"
    >
      ${header} ${content}
      <button
        class="mobile-section-toggle engine-expand"
        data-section-toggle="engine"
        aria-expanded="${session.expandedSections.has('engine')}"
      >
        ${session.expandedSections.has('engine') ? '收起详细分析' : '展开详细分析'}
      </button>
      <p class="engine-note">
        正分对白方有利，负分对黑方有利；M 表示强制将杀。每局面搜索约 0.7
        秒，评价为有限深度估计。
      </p>
      <details>
        <summary>走法评价规则与引擎许可</summary>
        <p>
          损失达到 0.50 / 1.00 / 2.00 兵，分别标记不精确 / 失误 /
          严重失误。这是本应用的启发式阈值，搜索深度不同可能造成波动。将杀局面单独判断。
        </p>
        <a href="./engine/COPYING.txt" target="_blank" rel="noreferrer">GPL-3.0 许可</a>
        ·
        <a href="./engine/SOURCE.txt" target="_blank" rel="noreferrer">
          对应源码与构建说明
        </a>
      </details>
    </section>
  `;
}

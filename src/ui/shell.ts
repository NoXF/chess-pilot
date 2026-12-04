import { traps } from '../domain/openings.js';
import type { TrainingSession } from '../state/session.js';
import { icon } from './icons.js';
import { renderPage } from './pages.js';
export function renderApp(session: TrainingSession): string {
  const { page, stats } = session;
  return /* HTML */ `
    <aside class="sidebar">
      <a class="brand" href="./">
        ♞
        <span>
          chess
          <span class="brand-light">pilot</span>
          <small>你的国际象棋学习伙伴</small>
        </span>
      </a>
      <div class="nav-label">学习空间</div>
      <nav>
        <button data-page="analysis" class="${page === 'analysis' ? 'active' : ''}">
          ${icon('book')}
          <span>自由研究</span>
        </button>
        <button data-page="train" class="${page === 'train' ? 'active' : ''}">
          ${icon('board')}
          <span>开局训练室</span>
        </button>
        <button data-page="traps" class="${page === 'traps' ? 'active' : ''}">
          ${icon('trap')}
          <span>经典陷阱</span>
          <b>${traps.length}</b>
        </button>
        <button data-page="review" class="${page === 'review' ? 'active' : ''}">
          ${icon('reset')}
          <span>复习与错题</span>
          <b>${stats.mistakes.length}</b>
        </button>
        <button data-page="stats" class="${page === 'stats' ? 'active' : ''}">
          ${icon('stats')}
          <span>学习记录</span>
        </button>
      </nav>
      <div class="side-note">
        <span>训练要点</span>
        <p>
          控制中心
          <br />
          发展子力
          <br />
          保护国王
        </p>
      </div>
      <div class="local">
        本地学习空间
        <small>
          ${session.store.unavailable
            ? '存储不可用，当前进度仅保留在内存'
            : '学习进度保存在此浏览器'}
        </small>
      </div>
    </aside>
    <main>
      <header>
        <div class="breadcrumb">
          学习空间
          <span>/</span>
          ${{
            analysis: '自由研究',
            train: '开局训练室',
            traps: '经典陷阱',
            review: '复习与错题',
            stats: '学习记录',
          }[page]}
        </div>
        <span class="header-tag">个人开局训练</span>
      </header>
      <div class="content">
        <div class="page-heading">
          <div>
            <h1>
              ${{
                analysis: '自由研究',
                train: '开局训练',
                traps: '经典陷阱',
                review: '复习与错题',
                stats: '学习记录',
              }[page]}
            </h1>
            <p>
              ${{
                analysis: '自由走棋、摆棋，结合引擎与对局数据研究局面',
                train: '选择执棋方与变化，逐步练习经典走法',
                traps: '从关键局面识别诱饵，练习安全应对',
                review: '重练曾经偏离的局面，巩固已学变化',
                stats: '查看训练次数、课程匹配率和错题记录',
              }[page]}
            </p>
          </div>
          <div class="daily">
            <strong>${stats.sessions}</strong>
            <span>已完成训练</span>
          </div>
        </div>
        ${renderPage(session)}
        <footer>
          Chess Pilot
          <span>个人开局训练</span>
          <span>15 条经典变化 · 5 个开局体系</span>
        </footer>
      </div>
    </main>
  `;
}

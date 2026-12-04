import { renderResearch } from './research.js';
import { openings, traps } from '../domain/openings.js';
import type { LearningStats, Mistake, Trap } from '../domain/types.js';
import type { TrainingSession } from '../state/session.js';
import { renderTraining } from './training.js';
import { escapeHtml } from './html.js';

function renderTrapCard(trap: Trap): string {
  return /* HTML */ `
    <article class="card">
      <span class="eyebrow">陷阱专项 · ${trap.side === 'w' ? '执白' : '执黑'}</span>
      <h2>${trap.name}</h2>
      <p>${trap.text}</p>
      <button class="primary" data-trap="${trap.id}">开始避险训练</button>
    </article>
  `;
}

function renderTraps(): string {
  return /* HTML */ `
    <div class="cards">${traps.map(renderTrapCard).join('')}</div>
    <div class="notice">
      陷阱库目前收录以上 ${traps.length}
      个局面。训练从关键决策点开始，识别危险走法并练习安全应对。
    </div>
  `;
}

function renderMistakeCard(
  mistake: Mistake,
  index: number,
  stats: LearningStats,
): string {
  const opening = openings.find((item) => item.id === mistake.opening);
  const due = stats.reviews[mistake.id]?.due ?? Date.now();
  return /* HTML */ `
    <article class="card">
      <span class="eyebrow">${due <= Date.now() ? '已到复习时间' : '可提前复习'}</span>
      <h2>${opening?.name ?? '开局复习'}</h2>
      <p>
        曾尝试 ${escapeHtml(mistake.san)} · ${mistake.side === 'w' ? '白方' : '黑方'}走棋
      </p>
      <p>下次复习：${new Date(due).toLocaleString('zh-CN')}</p>
      <button class="primary" data-review="${index}">重练这个局面</button>
    </article>
  `;
}

function renderCourseReviews(stats: LearningStats): string {
  const cards: string[] = [];
  for (const opening of openings) {
    opening.lines.forEach((line, index) => {
      const schedule = stats.reviews[`${opening.id}:${index}:line`];
      if (!schedule) return;
      const dueLabel =
        schedule.due <= Date.now()
          ? '已到期'
          : `下次：${new Date(schedule.due).toLocaleDateString('zh-CN')}`;
      cards.push(/* HTML */ `
        <article class="card">
          <h3>${opening.name} · ${line.name}</h3>
          <p>${dueLabel}</p>
          <button data-course="${opening.id}:${index}">再次练习</button>
        </article>
      `);
    });
  }
  return cards.join('') || '<p class="subtle">完成一条变化后，课程会加入复习计划。</p>';
}

function renderReview(session: TrainingSession): string {
  const { stats } = session;
  const mistakes = stats.mistakes.length
    ? stats.mistakes
        .map((mistake, index) => renderMistakeCard(mistake, index, stats))
        .join('')
    : /* HTML */ `
        <article class="card">
          <h2>还没有错题</h2>
          <p>训练中的偏离与陷阱会自动收录到这里。先开始一轮训练吧。</p>
          <button class="primary" data-page="train">开始训练</button>
        </article>
      `;
  return /* HTML */ `
    <div class="notice">
      采用间隔复习：失误后 10 分钟复习，成功后间隔从 1 天逐步翻倍，最长 30 天。 当前有
      ${session.dueCount()} 项到期。
    </div>
    <div class="cards">${mistakes}</div>
    <h2 class="review-heading">课程复习</h2>
    <div class="cards">${renderCourseReviews(stats)}</div>
  `;
}

function renderStats(session: TrainingSession): string {
  const { stats } = session;
  const matchRate = stats.attempts
    ? Math.round((stats.correct / stats.attempts) * 100)
    : 0;
  const metrics = [
    { label: '完成训练', value: stats.sessions },
    { label: '有效走法尝试', value: stats.attempts },
    { label: '课程匹配率', value: `${matchRate}%` },
    { label: '错题局面', value: stats.mistakes.length },
  ];
  return /* HTML */ `
    <div class="cards metrics">
      ${metrics
        .map(
          (metric) => /* HTML */ `
            <article class="card">
              <span>${metric.label}</span>
              <strong>${metric.value}</strong>
            </article>
          `,
        )
        .join('')}
    </div>
    <article class="card">
      <h2>你的个人开局书</h2>
      <p>
        学习模式下正确走法也会计入匹配率；此数据反映课程匹配情况，不代表棋力等级。数据仅保存在当前浏览器。
      </p>
      <h3>设计参考</h3>
      <p>
        <a
          href="https://chesstempo.com/opening-training/"
          target="_blank"
          rel="noreferrer"
        >
          ChessTempo：开局与间隔复习
        </a>
        ·
        <a href="https://lichess.org/opening" target="_blank" rel="noreferrer">
          Lichess：开局探索
        </a>
      </p>
    </article>
  `;
}

export function renderPage(session: TrainingSession): string {
  switch (session.page) {
    case 'analysis':
      return renderResearch(session);
    case 'train':
      return renderTraining(session);
    case 'traps':
      return renderTraps();
    case 'review':
      return renderReview(session);
    case 'stats':
      return renderStats(session);
  }
}

import type { TrainingSession } from '../state/session.js';
import { escapeHtml } from './html.js';

/** Expanded state survives board rerenders without duplicating controls or element IDs. */
export function mobileSectionStart(
  session: TrainingSession,
  id: string,
  title: string,
): string {
  const expanded = session.expandedSections.has(id);
  return `<section class="mobile-section ${expanded ? 'expanded' : ''}" data-section="${id}">
    <button class="mobile-section-toggle" data-section-toggle="${id}" aria-expanded="${expanded}" aria-controls="section-${id}">${escapeHtml(title)} · ${expanded ? '收起' : '展开'}</button>
    <div class="mobile-section-content" id="section-${id}">`;
}
export const mobileSectionEnd = '</div></section>';

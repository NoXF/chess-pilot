import type { Color, PieceSymbol } from 'chess.js';

// Original vector artwork: fixed geometry and explicit colors avoid OS fonts and emoji.
const silhouettes: Record<PieceSymbol, string> = {
  p: '<circle cx="32" cy="17" r="8"/><path d="M25 26h14l-3 8c0 7 3 11 8 16H20c5-5 8-9 8-16z"/>',
  r: '<path d="M16 10h8v8h5v-8h6v8h5v-8h8v17l-8 5 3 18H21l3-18-8-5z"/>',
  n: '<path d="M19 49c1-12 8-19 17-24l-9 2-8 8-8-5 10-16 9-4 2-5 8 8c11 7 13 21 8 36z"/>',
  b: '<path d="M24 30c-10-8-4-17 8-25 12 8 18 17 8 25l-5 5c0 6 4 11 9 15H20c5-4 9-9 9-15z"/>',
  q: '<path d="M13 19l11 9 8-16 8 16 11-9-8 24 1 7H20l1-7z"/><circle cx="12" cy="16" r="4"/><circle cx="32" cy="9" r="4"/><circle cx="52" cy="16" r="4"/>',
  k: '<path d="M29 4h6v6h6v6h-6v7h-6v-7h-6v-6h6z"/><path d="M24 40c-5-6-12-10-9-17 3-6 11-4 17 3 6-7 14-9 17-3 3 7-4 11-9 17l3 10H21z"/>',
};
const details: Record<PieceSymbol, string> = {
  p: '<path d="M25 29h14"/>',
  r: '<path d="M18 26h28M24 33h16M23 43h18"/>',
  n: '<circle cx="29" cy="20" r="1.5" fill="currentColor" stroke="none"/><path d="M38 19c7 8 8 18 5 25M14 29l5 2"/>',
  b: '<path d="M35 14l-8 10M25 31h14M27 37h10"/>',
  q: '<path d="M21 39h22M22 44h20"/>',
  k: '<path d="M32 26v10M24 40h16M23 45h18"/>',
};

export function renderPiece(color: Color, type: PieceSymbol): string {
  const fill = color === 'w' ? '#fffdf3' : '#273d33';
  const detail = color === 'w' ? '#33483e' : '#e0e8d9';
  return `<svg class="piece ${color}" viewBox="0 0 64 64" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <g fill="${fill}" stroke="#1e3029" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
      ${silhouettes[type]}
      <path d="M20 49h24l5 6v4H15v-4z"/>
    </g>
    <g fill="none" stroke="${detail}" color="${detail}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
      ${details[type]}<path d="M20 54h24"/>
    </g>
  </svg>`;
}

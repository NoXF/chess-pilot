// Lucide icon geometry (ISC), https://lucide.dev. See vendor/lucide-LICENSE.
const paths = {
  board:
    '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  trap: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  reset:
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  stats: '<path d="M3 3v18h18M9 17V9M14 17V5M19 17v-3"/>',
  hint: '<path d="M9 18h6M10 22h4M15.09 14a6 6 0 1 0-6.18 0C9.5 14.5 10 15 10 16h4c0-1 .5-1.5 1.09-2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  flip: '<path d="m3 16 4 4 4-4M7 20V4m14 4-4-4-4 4M17 4v16"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2"/>',
} as const;
export type IconName = keyof typeof paths;
export const icon = (name: IconName): string =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.book}</svg>`;

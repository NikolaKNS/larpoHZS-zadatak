export const BANNER_PRESETS = [
  { id: 'violet', label: 'Ljubičasta', colors: ['#7a5cff', '#2a1760'] },
  { id: 'dawn', label: 'Svetlo', colors: ['#ffd7b0', '#ad2646'] },
  { id: 'forest', label: 'Zelena', colors: ['#3caf86', '#0e2e28'] },
  { id: 'ink', label: 'Tamna', colors: ['#3a315c', '#6238ea'] },
  { id: 'sea', label: 'Plava', colors: ['#9fd4ff', '#123a66'] },
] as const;

export const DEFAULT_BANNER = 'preset:violet';

export function shownBanner(banner?: string) {
  if (banner && (banner.startsWith('data:image/') || banner.startsWith('preset:'))) return banner;
  return DEFAULT_BANNER;
}

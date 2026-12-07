const ENTRY_STATUS_ICONS = import.meta.glob<string>('./entry-status/*.webp', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export const entryStatusIconOf = (iconId: number): string | undefined =>
  ENTRY_STATUS_ICONS[`./entry-status/s${iconId}.webp`];

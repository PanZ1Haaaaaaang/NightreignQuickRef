const ENTRY_STATUS_ICONS = import.meta.glob<string>(['./potential-entries/*.webp', './relic-entries/*.webp'], {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export const entryStatusIconOf = (iconId: number): string | undefined => {
  const filename = `s${iconId}.webp`;
  return ENTRY_STATUS_ICONS[`./potential-entries/${filename}`] ?? ENTRY_STATUS_ICONS[`./relic-entries/${filename}`];
};

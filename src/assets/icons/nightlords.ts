const NIGHTLORD_IMAGES = import.meta.glob<string>('./nightlords/s*.webp', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export const nightlordImageOf = (iconId: number): string | undefined =>
  NIGHTLORD_IMAGES[`./nightlords/s${iconId}.webp`];

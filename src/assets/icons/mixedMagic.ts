// Magic.csv 中 [Magic Cocktail] 的 iconId，以出招表的属性痕组合为键。
const MIXED_MAGIC_ICON_IDS: Readonly<Record<string, number>> = {
  火: 6800,
  魔: 6801,
  雷: 6802,
  圣: 6803,
  魔火: 6810,
  火雷: 6811,
  火圣: 6812,
  魔雷: 6813,
  魔圣: 6814,
  雷圣: 6815,
  魔火雷: 6820,
  魔火圣: 6821,
  火雷圣: 6822,
  魔雷圣: 6823,
};

const MIXED_MAGIC_IMAGES = import.meta.glob<string>('../char/s68*.webp', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export const mixedMagicIconOf = (mark: string): string | undefined =>
  MIXED_MAGIC_IMAGES[`../char/s${MIXED_MAGIC_ICON_IDS[mark]}.webp`];

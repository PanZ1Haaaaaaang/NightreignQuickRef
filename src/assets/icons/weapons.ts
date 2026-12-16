// 仅收集 URL。图鉴、搜索结果和盾牌表按需加载各自可见的图片。
const WEAPON_IMAGES = import.meta.glob<string>('../Weapons/s*.{webp,png}', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export function weaponImageOf(iconId: number): string | undefined {
  return WEAPON_IMAGES[`../Weapons/s${iconId}.webp`] ?? WEAPON_IMAGES[`../Weapons/s${iconId}.png`];
}

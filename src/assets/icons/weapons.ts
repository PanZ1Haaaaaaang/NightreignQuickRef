// 仅收集 URL，页面按需加载可见图片。
const WEAPON_IMAGES = import.meta.glob<string>('../Weapons/s*.{webp,png}', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export function weaponImageOf(iconId: number): string | undefined {
  return WEAPON_IMAGES[`../Weapons/s${iconId}.webp`] ?? WEAPON_IMAGES[`../Weapons/s${iconId}.png`];
}

export const weaponReferences = __WEAPON_REFERENCES__;

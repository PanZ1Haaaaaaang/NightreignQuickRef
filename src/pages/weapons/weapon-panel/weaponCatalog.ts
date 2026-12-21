import { weaponImageOf } from '@/assets/icons/weapons';
import { getWeaponSources } from '@/features/weapons/weaponRelics';
import type { WeaponPanelCatalog } from '@/types';

export { WEAPON_CATEGORIES } from '@/features/weapons/weaponCategories';

export const QUALITIES = [
  { label: '白色', short: '白', color: 'default', value: 0 },
  { label: '蓝色', short: '蓝', color: 'blue', value: 1 },
  { label: '紫色', short: '紫', color: 'purple', value: 2 },
  { label: '金色（传说武器）', short: '金', color: 'gold', value: 3 },
] as const;
export function availableCurses(weapon: WeaponPanelCatalog['weapons'][number]) {
  const sources = getWeaponSources(weapon.familyId);
  return !sources.length || sources.some((s) => s.value === 'invader') ? weapon.cursedInstances : [];
}

export function catalogFamilies(data: WeaponPanelCatalog) {
  const ids = Object.keys(data.families).map(Number);
  const nameCounts = new Map<string, number>();
  for (const id of ids) {
    const { name } = data.weapons[id];
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
  }
  return ids.map((id) => {
    const { name } = data.weapons[id];
    return {
      value: id,
      name,
      category: data.weapons[id].wepType,
      rarity: data.weapons[id].rarity,
      image: weaponImageOf(data.weapons[id].iconId),
      label: nameCounts.get(name) === 1 ? name : `${name}（${id}）`,
      hasCurse: data.families[id].some((variant) => availableCurses(data.weapons[variant]).length > 0),
    };
  });
}

export type WeaponFamily = ReturnType<typeof catalogFamilies>[number];

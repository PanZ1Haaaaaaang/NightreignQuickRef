import { weaponImageOf } from '@/assets/icons/weapons';
import { getWeaponSources } from '@/features/weapons/weaponRelics';
import type { WeaponPanelCatalog } from '@/types';

export const WEAPON_CATEGORIES: Readonly<Record<number, string>> = {
  1: '短剑',
  3: '直剑',
  5: '大剑',
  7: '特大剑',
  9: '曲剑',
  11: '大曲剑',
  13: '刀',
  14: '双头剑',
  15: '刺剑',
  16: '重刺剑',
  17: '斧',
  19: '大斧',
  21: '槌',
  23: '大槌',
  24: '连枷',
  25: '矛',
  28: '大矛',
  29: '戟',
  31: '镰刀',
  35: '拳头',
  37: '钩爪',
  39: '软鞭',
  41: '特大武器',
  51: '弓',
  53: '大弓',
  55: '弩',
  56: '弩炮',
  57: '法杖',
  61: '圣印记',
  65: '小盾',
  67: '中盾',
  69: '大盾',
  87: '火把',
};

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

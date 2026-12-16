import type { WeaponPanelCatalog } from '@/types';

export const AFFINITY_LABELS: Readonly<Record<string, string>> = {
  none: '无质变',
  fire: '火焰质变',
  lightning: '雷电质变',
  holy: '神圣质变',
  magic: '魔力质变',
  cold: '寒冷质变',
  poison: '毒质变',
  blood: '血质变',
  occult: '神秘质变',
  rot: '腐败质变',
  sleep: '睡眠质变',
  madness: '发狂质变',
} satisfies Record<WeaponPanelCatalog['weapons'][number]['affinity'], string>;

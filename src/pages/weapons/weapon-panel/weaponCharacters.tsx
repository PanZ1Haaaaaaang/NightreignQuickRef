import { Tag } from 'antd';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import { convertNightfarerStats, findTeardropAffixes, getTeardropAffixes } from '@/features/nightfarers/conversion';
import { findCharacterLevel, readNightfarerStats } from '@/features/nightfarers/levels';
import { getLipulaOption } from '@/features/nightfarers/lipula';
import { calculateWeaponPanel } from '@/features/weapons/weaponPanel';
import type { WeaponRelicAddition } from '@/features/weapons/weaponRelics';
import type { CharacterDetailData, NightfarerName, WeaponPanelCatalog } from '@/types';
import styles from './weaponPanelView.module.css';

export type CharacterSettings = Partial<Record<NightfarerName, { affixes?: string[]; trade?: string }>>;
export type ComparisonRow = ReturnType<typeof getCharacterPanels>[number];

export const renderComparisonName = (_: unknown, row: Pick<ComparisonRow, 'name' | 'converted'>) => (
  <span className={styles.characterName}>
    <CharacterAvatar name={row.name} />
    {row.converted && <Tag color="cyan">转职</Tag>}
  </span>
);

/** 共用一份同等级、同装备下的角色数据，保证详情、面板对比和战技分段都使用相同的转职配置。 */
export function getCharacterPanels(
  data: WeaponPanelCatalog,
  weaponId: number,
  reinforcement: number,
  levels: CharacterDetailData,
  level: number,
  settings: CharacterSettings,
  addition?: WeaponRelicAddition,
) {
  return (Object.keys(levels) as NightfarerName[]).flatMap((name) => {
    const base = readNightfarerStats(findCharacterLevel(levels[name], level));
    if (!base) return [];

    const choice = settings[name];
    const affixes = findTeardropAffixes(getTeardropAffixes(name), choice?.affixes ?? []);
    const trade = getLipulaOption(choice?.trade, level);
    const converted = affixes.length > 0 || !!trade;
    const stats = converted ? convertNightfarerStats(base, affixes, trade, level) : base;
    return [{ name, stats, converted, panel: calculateWeaponPanel(data, weaponId, reinforcement, stats, addition) }];
  });
}

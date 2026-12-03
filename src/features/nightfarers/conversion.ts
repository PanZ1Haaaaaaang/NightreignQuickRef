import teardropJson from '@/data/zh-CN/teardrop-conversion.json';
import type {
  NightfarerName,
  NightfarerStat,
  NightfarerStats,
  TeardropAffix,
  TeardropConversionData,
  TeardropLipulaOption,
} from '@/types';

export const TEARDROP_DATA = teardropJson as TeardropConversionData;

const teardropsByName = new Map(TEARDROP_DATA.characters.map((character) => [character.name, character]));

export const getTeardropAffixes = (name: NightfarerName) => teardropsByName.get(name)?.affixes ?? [];

export const shortAffixName = (name: string) => name.replace(/^【.*?】/, '');

export const findTeardropAffixes = (affixes: TeardropAffix[], ids: readonly (string | undefined)[]) =>
  ids.map((id) => affixes.find((affix) => affix.entryId === id)).filter((affix) => affix !== undefined);

export const getTeardropAffixChange = (affix: TeardropAffix, stat: NightfarerStat, level: number): number => {
  const { affixMaxLevel } = TEARDROP_DATA.meta;
  const end = (affix.boost[stat] ?? 0) - (affix.reduce[stat] ?? 0);
  if (level >= affixMaxLevel) return end;
  const start = affix.level1[stat] ?? 0;
  const increment = ((end - start) * (level - 1)) / (affixMaxLevel - 1);
  // 游戏使用 CVTTSS2SI 向 0 截断；负值不能用 Math.floor。
  return Math.trunc(start + increment);
};

export const getTeardropAffixLevels = (affix: TeardropAffix) => {
  const { baseLevel } = TEARDROP_DATA.meta;
  return Array.from({ length: baseLevel }, (_, index) => {
    const level = index + 1;
    const changes = Object.fromEntries(
      TEARDROP_DATA.attributes.map((stat) => [stat, getTeardropAffixChange(affix, stat, level)]),
    ) as NightfarerStats;
    return { level, ...changes };
  });
};

export const convertNightfarerStats = (
  base: NightfarerStats,
  affixes: readonly TeardropAffix[],
  lipula?: TeardropLipulaOption,
  level = TEARDROP_DATA.meta.baseLevel,
): NightfarerStats => {
  const stats = { ...(lipula?.stats ?? base) };
  for (const key of Object.keys(stats) as NightfarerStat[]) {
    for (const affix of affixes) {
      stats[key] += getTeardropAffixChange(affix, key, level);
    }
    // 游戏在结算所有转职词条后，将低于 0 的能力点按 0 计。
    stats[key] = Math.max(0, stats[key]);
  }
  return stats;
};

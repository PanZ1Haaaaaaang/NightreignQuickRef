import lipulaStatsJson from '@/data/zh-CN/lipula-trade-stats.json';
import type { NightfarerStat, TeardropLipulaOption } from '@/types';

const ANCHOR_LEVELS = [1, 2, 12, 15] as const;

export const LIPULA_OPTIONS = lipulaStatsJson.options.map((option) => ({
  ...option,
  stats: option.statAnchors[15],
})) satisfies TeardropLipulaOption[];

type LipulaTrade = (typeof LIPULA_OPTIONS)[number];

const optionsByKey = new Map(LIPULA_OPTIONS.map((option) => [option.key, option]));

export const getLipulaTradeLevels = ({ statAnchors }: LipulaTrade) =>
  ANCHOR_LEVELS.flatMap((startLevel, index) => {
    const startStats = statAnchors[startLevel];
    const endLevel = ANCHOR_LEVELS[index + 1];
    if (endLevel === undefined) return [{ level: startLevel, ...startStats }];

    const endStats = statAnchors[endLevel];
    const levels = endLevel - startLevel;
    return Array.from({ length: levels }, (_, offset) => {
      const stats = { ...startStats };
      for (const stat of Object.keys(stats) as NightfarerStat[]) {
        const increment = ((endStats[stat] - startStats[stat]) * offset) / levels;
        stats[stat] = Math.trunc(startStats[stat] + increment);
      }
      return { level: startLevel + offset, ...stats };
    });
  });

export const getLipulaOption = (key?: string, level = 15) => {
  const option = key ? optionsByKey.get(key) : undefined;
  if (!option || level === 15) return option;
  const row = getLipulaTradeLevels(option)[level - 1];
  if (!row) return undefined;
  const { level: _level, ...stats } = row;
  return { ...option, stats };
};

import type { DropGroup } from '@/types';
import { TERRAIN_CONFIG, type TerrainKey } from '@/config/terrainConfig';

export const TERRAIN_OPTIONS = TERRAIN_CONFIG.map(({ key, commonName }) => ({ value: key, label: commonName }));

/**
 * 据点名 → 特殊地形。只看 names[0]，避免「癫火山妖」里的“火山”把（癫火）大型营地误判进来。
 * 大空洞的卡片名都以「大空洞-」开头；主城 Boss 那块「主城Boss，野外红名，大空洞左上主城下水道」也含「大空洞」。
 */
const TERRAIN_KEYWORDS: Array<[TerrainKey, string[]]> = [
  ['greatHollow', ['大空洞']],
  ['crater', ['火山']],
  ['mountaintop', ['山顶']],
  ['shroudedCity', ['隐城']],
  ['rottedWoods', ['腐败森林']],
];

export const terrainOf = (group: DropGroup): TerrainKey | null => {
  const name = group.names[0] ?? '';
  const hit = TERRAIN_KEYWORDS.find(([, keywords]) => keywords.some((keyword) => name.includes(keyword)));
  return hit ? hit[0] : null;
};

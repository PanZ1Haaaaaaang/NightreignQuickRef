import blessingData from '@/data/zh-CN/legendary-weapon-effects.json';
import { blessingOf } from './blessingReferences';

export const weaponBlessings = Object.entries(blessingData[0]).map(([name, effects]) => ({
  name,
  ...effects,
  statusIconId: blessingOf(effects.weaponId)?.iconId,
  hits: '命中段' in effects ? effects.命中段 : [],
  bonusNote: '词条说明' in effects ? effects.词条说明 : undefined,
}));

/** 两种击杀成长庇佑的第 1–30、31–50、51–100 层均按百分点累加。 */
export function blessingAttackPercent(steps: readonly number[], count: number) {
  const first = Math.max(0, Math.min(count, 30));
  const second = Math.max(0, Math.min(count, 50) - 30);
  const third = Math.max(0, Math.min(count, 100) - 50);
  return Number((first * steps[0] + second * steps[1] + third * steps[2]).toFixed(2));
}

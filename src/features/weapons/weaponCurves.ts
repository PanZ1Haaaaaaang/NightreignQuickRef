import curves from '../../data/zh-CN/weapon-curves.json' with { type: 'json' };
import type { WeaponCurve } from '@/types';

export const weaponCurves: Readonly<Record<number, WeaponCurve>> = curves;

const CURVE_SEGMENTS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
] as const;

/** CalcCorrectGraph 成长值以百分数表示，分段插值后保留计算精度。 */
export function curvePercent(curve: WeaponCurve, points: number): number {
  if (points <= curve.stageMaxVal0) return curve.stageMaxGrowVal0;
  for (const [left, right] of CURVE_SEGMENTS) {
    const low = curve[`stageMaxVal${left}`];
    const high = curve[`stageMaxVal${right}`];
    if (points > high || high === low) continue;
    const ratio = (points - low) / (high - low);
    const shape = curve[`adjPt_maxGrowVal${left}`];
    const growth = shape > 0 ? ratio ** shape : 1 - (1 - ratio) ** Math.abs(shape);
    const start = curve[`stageMaxGrowVal${left}`];
    return start + (curve[`stageMaxGrowVal${right}`] - start) * growth;
  }
  return curve.stageMaxGrowVal4;
}

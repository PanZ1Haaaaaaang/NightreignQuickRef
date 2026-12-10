import type { NightfarerStats, WeaponPanelParameters, WeaponPanelStat, WeaponScalingDamageType } from '@/types';

// EquipParamWeapon / AttackElementCorrectParam 中的 Dark 在游戏里显示为神圣。
const DAMAGE_FIELDS = [
  ['physical', 'Physics', 'physicsAtkRate'],
  ['magic', 'Magic', 'magicAtkRate'],
  ['fire', 'Fire', 'fireAtkRate'],
  ['lightning', 'Thunder', 'thunderAtkRate'],
  ['holy', 'Dark', 'darkAtkRate'],
] as const satisfies readonly [WeaponScalingDamageType, string, string][];

const STAT_FIELDS = [
  ['力气', 'Strength', 'Strength'],
  ['灵巧', 'Agility', 'Dexterity'],
  ['智力', 'Magic', 'Magic'],
  ['信仰', 'Faith', 'Faith'],
  ['感应', 'Luck', 'Luck'],
] as const satisfies readonly [WeaponPanelStat, string, string][];

const CURVE_SEGMENTS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
] as const;
export const WEAPON_REFERENCE_PANEL_RATE = 0.6;

function curvePercent(curve: WeaponPanelParameters['curves'][number], points: number): number {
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

/** 用实际质变行计算武器攻击力。强化等级相对于该武器的基础品质。 */
export function calculateWeaponPanel(
  parameters: WeaponPanelParameters,
  weaponId: number,
  level: number,
  stats: Readonly<Pick<NightfarerStats, WeaponPanelStat>>,
) {
  const weapon = parameters.weapons[weaponId];
  if (!weapon) throw new RangeError(`找不到 EquipParamWeapon ${weaponId}`);

  const reinforceId = weapon.reinforceTypeId + level;
  const reinforce = parameters.reinforcements[reinforceId];
  if (!Number.isInteger(level) || level < 0 || !reinforce || reinforce.maxReinforceLevel !== level) {
    throw new RangeError(`武器 ${weaponId} 无强化等级 +${level}`);
  }

  const correction = parameters.attackElementCorrections[weapon.attackElementCorrectId];
  if (!correction) throw new RangeError(`找不到 AttackElementCorrectParam ${weapon.attackElementCorrectId}`);

  const parts = DAMAGE_FIELDS.map(([damageType, paramDamage, reinforceField]) => {
    const rawBase = weapon[`attackBase${paramDamage}`];
    const base = rawBase * reinforce[reinforceField];
    const curveId = weapon[`correctType_${paramDamage}`];
    if (rawBase === 0) return { damageType, rawBase, curveId, base, bonus: 0, total: 0, scaling: [] };

    const curve = parameters.curves[curveId];
    if (!curve) throw new RangeError(`找不到 CalcCorrectGraph ${curveId}`);
    const scaling = STAT_FIELDS.filter(([, , key]) => correction[`is${key}Correct_by${paramDamage}`] === 1).map(
      ([stat, weaponStat, paramStat]) => {
        const points = stats[stat];
        if (!Number.isFinite(points)) throw new RangeError(`无效的能力值 ${stat}`);
        const override = correction[`overwrite${paramStat}CorrectRate_by${paramDamage}`];
        const rawWeight = override === -1 ? weapon[`correct${weaponStat}`] : override;
        const weight = rawWeight * reinforce[`correct${weaponStat}Rate`];
        const influenceRate = correction[`Influence${paramStat}CorrectRate_by${paramDamage}`];
        const growth = curvePercent(curve, points);
        // 卡利亚权杖的旧面板对照使用完整补正。影响率另留作实战核验。
        const multiplier = (weight / 100) * (growth / 100);
        return { stat, points, weight, growth, influenceRate, multiplier };
      },
    );
    const bonus = base * scaling.reduce((total, stat) => total + stat.multiplier, 0);

    return { damageType, rawBase, curveId, base, bonus, total: base + bonus, scaling };
  });
  const rawTotal = parts.reduce((total, part) => total + part.total, 0);
  return {
    reinforceId,
    parts,
    rawTotal,
    // 旧面板的回归口径。动作倍率、等级限制及实际扣血需另外结算。
    referenceTotal: Math.floor(rawTotal * WEAPON_REFERENCE_PANEL_RATE),
  };
}

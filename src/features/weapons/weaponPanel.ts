import type {
  DamageType,
  NightfarerStats,
  WeaponPanelParameters,
  WeaponPanelStat,
  WeaponScalingDamageType,
  WeaponSkillHit,
  WeaponSource,
  WeaponSpellCatalog,
  WeaponSpellHit,
} from '@/types';
import type { WeaponRelicAddition } from './weaponRelics';

const PHYSICAL_ATTACK_TYPES: Readonly<Partial<Record<number, DamageType>>> = {
  0: 'slash',
  1: 'strike',
  2: 'pierce',
  3: 'standard',
};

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

// SpEffectParam 7120001–7120304。九把可附加的出击武器均从白色 +0 开始。
const ELEMENTAL_RELIC_OFFSETS = [
  { physical: -30, element: 33 },
  { physical: -40, element: 44 },
  { physical: -50, element: 55 },
  { physical: -60, element: 66 },
] as const;

export function getWeaponSpellSlots(
  catalog: WeaponSpellCatalog,
  weaponId: number,
  level: number,
  cursed: boolean,
  source?: WeaponSource,
) {
  const weapon = catalog.weapons[weaponId];
  if (!weapon) return;
  const second = new Set<number>();
  if (!cursed && (!source || source === 'initial') && weapon.directSecond !== null) second.add(weapon.directSecond);
  // 普通触媒强化后保留原法术。诅咒触媒只查当前强化等级的诅咒实例。
  for (const pool of weapon.pools) {
    if (source === 'initial') continue;
    if (pool.cursed !== cursed || (cursed ? pool.level !== level : pool.level > level)) continue;
    for (const id of catalog.pools[pool.tableId]) second.add(id);
  }
  return { first: weapon.first, second: [...second] };
}

/** 施法加成已包含触媒强化与能力补正，按站内法术公式只在命中段乘一次参考系数。 */
export function calculateSpellHit(hit: WeaponSpellHit, scaling: number) {
  const parts = (Object.entries(hit.base) as [DamageType, number][]).map(([type, base]) => ({
    type,
    base,
    reference: (base * WEAPON_REFERENCE_PANEL_RATE * scaling) / 100,
  }));
  return { parts, referenceTotal: parts.reduce((sum, part) => sum + part.reference, 0) };
}

type AttackStats = Readonly<Pick<NightfarerStats, WeaponPanelStat>>;
type ParamDamage = (typeof DAMAGE_FIELDS)[number][1];

/** MenuValueTableParam 100–105 按下限分档，零权重不显示字母。 */
export function weaponScalingGrade(grades: WeaponPanelParameters['scalingGrades'], weight: number) {
  return (['S', 'A', 'B', 'C', 'D', 'E'] as const).find((grade) => weight >= grades[grade]) ?? '—';
}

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

function attackScaling(
  weapon: WeaponPanelParameters['weapons'][number],
  reinforce: WeaponPanelParameters['reinforcements'][number],
  correction: WeaponPanelParameters['attackElementCorrections'][number],
  curve: WeaponPanelParameters['curves'][number],
  damage: ParamDamage,
  stats: AttackStats,
) {
  return STAT_FIELDS.filter(([, , key]) => correction[`is${key}Correct_by${damage}`] === 1).map(
    ([stat, weaponStat, paramStat]) => {
      const points = stats[stat];
      if (!Number.isFinite(points)) throw new RangeError(`无效的能力值 ${stat}`);
      const override = correction[`overwrite${paramStat}CorrectRate_by${damage}`];
      const rawWeight = override === -1 ? weapon[`correct${weaponStat}`] : override;
      const weight = rawWeight * reinforce[`correct${weaponStat}Rate`];
      const influenceRate = correction[`Influence${paramStat}CorrectRate_by${damage}`];
      const growth = curvePercent(curve, points);
      // 已核面板及本批战技使用完整补正。本批战技所用覆盖行的影响率均为 100%。
      const multiplier = (weight / 100) * (growth / 100);
      return { stat, points, weight, growth, influenceRate, multiplier };
    },
  );
}

/** 强化等级相对于装备的初始品质，普通和诅咒实例均按实际强化行取值。 */
function resolveReinforcement(parameters: WeaponPanelParameters, weaponId: number, level: number) {
  const weapon = parameters.weapons[weaponId];
  if (!weapon) throw new RangeError(`找不到 EquipParamWeapon ${weaponId}`);

  const reinforceId = weapon.reinforceTypeId + level;
  const reinforce = parameters.reinforcements[reinforceId];
  if (!Number.isInteger(level) || level < 0 || !reinforce || reinforce.maxReinforceLevel !== level) {
    throw new RangeError(`武器 ${weaponId} 无强化等级 +${level}`);
  }
  return { weapon, reinforce, reinforceId };
}

/** 仅计算装备强化，保留取整前的防御强度。 */
export function calculateWeaponGuardBoost(parameters: WeaponPanelParameters, weaponId: number, level: number) {
  const { weapon, reinforce } = resolveReinforcement(parameters, weaponId, level);
  const base = weapon.staminaGuardDef;
  const rate = reinforce.staminaGuardDefRate;
  return { base, rate, total: base * rate };
}

// 触媒的施法补正与敲击面板分开。风暴管束者的近战版手杖不使用触媒补正行。
function spellScaling(
  parameters: WeaponPanelParameters,
  weapon: WeaponPanelParameters['weapons'][number],
  reinforce: WeaponPanelParameters['reinforcements'][number],
  stats: AttackStats,
) {
  const id = weapon.attackElementCorrectId;
  if (id !== 20000 && id !== 30000) return null;
  const damage = id === 20000 ? 'Magic' : 'Dark';
  const curveId = weapon[`correctType_${damage}`];
  const [scaling] = attackScaling(
    weapon,
    reinforce,
    parameters.attackElementCorrections[id],
    parameters.curves[curveId],
    damage,
    stats,
  );
  const rate = reinforce.correctSpellScalingRate;
  // 影响率作用于基础 100 与能力加成之和。此处只求加成，未结算法术威力。
  const raw = scaling.influenceRate * rate * (1 + scaling.multiplier);
  const school = id === 20000 ? '魔法' : '祷告';
  return {
    school,
    label: `${school}加成`,
    curveId,
    ...scaling,
    rate,
    raw,
    // 消除整数边界的浮点误差，例如智力 11 的辉石杖会算出 104.99999999999999。
    total: Math.floor(raw + raw * Number.EPSILON),
  };
}

/** 用实际质变行计算武器攻击力。 */
export function calculateWeaponPanel(
  parameters: WeaponPanelParameters,
  weaponId: number,
  level: number,
  stats: AttackStats,
  addition?: WeaponRelicAddition,
) {
  const { weapon, reinforce, reinforceId } = resolveReinforcement(parameters, weaponId, level);
  const correction = parameters.attackElementCorrections[weapon.attackElementCorrectId];
  if (!correction) throw new RangeError(`找不到 AttackElementCorrectParam ${weapon.attackElementCorrectId}`);

  const element = addition && 'element' in addition ? addition.element : undefined;
  const ailment = addition && 'status' in addition ? addition : undefined;
  const offsets = ELEMENTAL_RELIC_OFFSETS[level];
  // 异常附加的五个 AttackPowerRate 均为 0.85，量表本身不打折。
  const relicRate = ailment ? 0.85 : 1;
  const parts = DAMAGE_FIELDS.map(([damageType, paramDamage, reinforceField]) => {
    const rawBase = weapon[`attackBase${paramDamage}`];
    const base = rawBase * reinforce[reinforceField];
    const curveId = weapon[`correctType_${paramDamage}`];
    const curve = parameters.curves[curveId];
    if (rawBase && !curve) throw new RangeError(`找不到 CalcCorrectGraph ${curveId}`);
    const scaling = rawBase ? attackScaling(weapon, reinforce, correction, curve, paramDamage, stats) : [];
    const bonus = base * scaling.reduce((total, stat) => total + stat.multiplier, 0);
    // 固定增减量不再吃强化和能力补正。咒爪等低物理分项暂按最低 0 试算。
    let relicOffset = 0;
    if (element && damageType === 'physical') relicOffset = offsets.physical;
    if (element === damageType) relicOffset = offsets.element;
    const adjusted = (base + bonus) * relicRate + relicOffset;
    return {
      damageType,
      rawBase,
      curveId,
      base,
      bonus,
      relicOffset,
      relicRate,
      clamped: adjusted < 0,
      total: Math.max(0, adjusted),
      scaling,
    };
  });
  const rawTotal = parts.reduce((total, part) => total + part.total, 0);
  const meters = (parameters.buildup[weaponId] ?? []).map(({ status, curveId, baseByLevel }) => ({
    status,
    curveId,
    base: baseByLevel[level],
    relicBase: 0,
  }));
  if (ailment) {
    // 执行者的刀已有出血。相同量表合并基值，异种量表分开计算。
    const existing = meters.find(({ status }) => status === ailment.status);
    if (existing) existing.relicBase = ailment.base;
    else meters.push({ status: ailment.status, curveId: 6, base: 0, relicBase: ailment.base });
  }
  const buildup = meters.map((meter) => {
    const { curveId, base, relicBase } = meter;
    const growth = curvePercent(parameters.curves[curveId], stats.感应);
    const multiplier = 1 + growth / 100;
    return { ...meter, growth, relicTotal: relicBase * multiplier, total: (base + relicBase) * multiplier };
  });
  return {
    reinforceId,
    parts,
    buildup,
    spellScaling: spellScaling(parameters, weapon, reinforce, stats),
    rawTotal,
    // 旧面板的回归口径。动作倍率、等级限制及实际扣血需另外结算。
    referenceTotal: Math.floor(rawTotal * WEAPON_REFERENCE_PANEL_RATE),
  };
}

/** 计算单一命中参数行的 A / B 贡献，保留各属性和取整前数值。 */
export function calculateWeaponSkillHit(
  parameters: WeaponPanelParameters,
  corrections: WeaponPanelParameters['attackElementCorrections'],
  weaponId: number,
  panel: ReturnType<typeof calculateWeaponPanel>,
  stats: AttackStats,
  hit: WeaponSkillHit,
) {
  const weapon = parameters.weapons[weaponId];
  const reinforce = parameters.reinforcements[panel.reinforceId];
  const correctionId = hit.correctionId < 0 ? weapon.attackElementCorrectId : hit.correctionId;
  const correction = corrections[correctionId] ?? parameters.attackElementCorrections[correctionId];
  // 252 和 253 分别引用当前武器的第二和第一物理类别。
  const attribute =
    hit.atkAttribute === 252 ? weapon.atkAttribute2 : hit.atkAttribute === 253 ? weapon.atkAttribute : hit.atkAttribute;
  const parts = DAMAGE_FIELDS.flatMap(([damageType, paramDamage], index) => {
    const part = panel.parts[index];
    const motion = hit.motion[damageType] ?? 0;
    const hitBase = hit.base[damageType] ?? 0;
    // 异常附加的 AttackPowerRate 只作用于武器面板分项；实测附魔的临时攻击力不折减。
    const weaponAttack = part.total + (hit.weaponAttackBonus?.[damageType] ?? 0);
    const weaponContribution = weaponAttack * (motion / 100);
    if (!weaponContribution && !hitBase) return [];

    const curve = parameters.curves[part.curveId];
    if (hitBase && !hit.baseOnly && (!curve || !correction)) {
      throw new RangeError(`命中行 ${hit.attackId} 缺少战技基础攻击补正参数`);
    }
    const scaling =
      hitBase && !hit.baseOnly ? attackScaling(weapon, reinforce, correction, curve, paramDamage, stats) : [];
    const base = hitBase * reinforce.baseAtkRate;
    const bonus = base * scaling.reduce((total, stat) => total + stat.multiplier, 0);
    const total = weaponContribution + base + bonus;
    return [
      {
        damageType,
        attackType: damageType === 'physical' ? PHYSICAL_ATTACK_TYPES[attribute] : damageType,
        curveId: part.curveId,
        motion,
        weaponAttack,
        weaponContribution,
        hitBase,
        base,
        bonus,
        scaling,
        reference: total * WEAPON_REFERENCE_PANEL_RATE,
      },
    ];
  });
  const rate = hit.weaponStatusRate;
  return {
    parts,
    // 武器量表含出击遗物附加，战技独立施加的效果由对应命中行另行处理。
    weaponBuildup: rate
      ? panel.buildup.map(({ status, total, relicTotal }) => ({
          status,
          total: (total * rate) / 100,
          ...(relicTotal ? { relicTotal: (relicTotal * rate) / 100 } : {}),
        }))
      : [],
    effectiveCorrectionId: correctionId,
    referenceTotal: parts.reduce((sum, part) => sum + part.reference, 0),
  };
}

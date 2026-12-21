import type { StatusType, WeaponEnchantment, WeaponPanelCatalog, WeaponScalingDamageType } from '@/types';
import type { WeaponRelicAddition } from './weaponRelics';
import { type calculateWeaponPanel, WEAPON_REFERENCE_PANEL_RATE } from './weaponPanel.ts';

type Weapon = WeaponPanelCatalog['weapons'][number];
type Element = Exclude<WeaponScalingDamageType, 'physical'>;

const attributes: Readonly<Partial<Record<number, Element | StatusType>>> = {
  10: 'magic',
  11: 'fire',
  12: 'lightning',
  13: 'holy',
  20: 'poison',
  21: 'scarletRot',
  22: 'bleed',
  23: 'frostbite',
  24: 'sleep',
  25: 'madness',
  26: 'deathBlight',
};

/** 图鉴图标属于武器本体。临时附魔的图标单独跟随加值。 */
export function panelElements(weapon: Weapon, addition?: WeaponRelicAddition): (Element | 'magicFire')[] {
  if (addition && 'element' in addition) {
    // 咒爪附加异种属性时，游戏的面板同时保留原有魔力图标。
    return weapon.familyId === 21750000 && addition.element !== 'magic'
      ? ['magic', addition.element]
      : [addition.element];
  }
  if (weapon.familyId === 2140000) return ['magicFire'];
  const { affinity } = weapon;
  if (affinity === 'magic' || affinity === 'fire' || affinity === 'lightning' || affinity === 'holy') return [affinity];
  if (weapon.attackBaseDark) return ['holy'];
  if (weapon.attackBaseThunder) return ['lightning'];
  if (weapon.attackBaseFire) return ['fire'];
  if (weapon.attackBaseMagic) return ['magic'];
  return [];
}

/** 武器直接命中时的 spAttribute。254 沿用原属性，不能用攻击力最高的分项推断。 */
export function attackAttribute(
  data: WeaponPanelCatalog,
  variant: number,
  addition?: WeaponRelicAddition,
  enchantment?: WeaponEnchantment,
) {
  if (enchantment && enchantment.spAttribute !== 254) return attributes[enchantment.spAttribute];
  if (addition) return 'element' in addition ? addition.element : addition.status;
  const match = Object.entries(data.spAttributes).find(([, ids]) => ids.includes(variant));
  return match ? attributes[Number(match[0])] : undefined;
}

export function weaponEnchantments(skillId: number | undefined, weaponType: number) {
  const group = skillId === undefined ? undefined : __WEAPON_ENCHANTMENTS__.skills[skillId];
  if (!group) return;
  const effects = group.effects.filter((effect) => !effect.guard || effect.guard.weaponType === weaponType);
  return effects.length ? { name: group.name, effects } : undefined;
}

type Panel = ReturnType<typeof calculateWeaponPanel>;

export function flatEnchantmentBonus(effect?: WeaponEnchantment) {
  return (effect?.flat?.power ?? 0) * WEAPON_REFERENCE_PANEL_RATE;
}

/** 物理攻击力倍率作用于强化和能力补正，出击遗物的固定偏移与临时附加值另计。 */
export function enchantmentBonus(part: Panel['parts'][number], effect?: WeaponEnchantment) {
  if (effect?.flat?.type === part.damageType) return flatEnchantmentBonus(effect);
  if (effect?.physicalRate && part.damageType === 'physical') {
    const adjusted = (part.base + part.bonus) * part.relicRate * effect.physicalRate + part.relicOffset;
    return (Math.max(0, adjusted) - part.total) * WEAPON_REFERENCE_PANEL_RATE;
  }
  return 0;
}

/** 面板整数与固定附加值分别显示。只影响伤害结算的倍率不写入攻击力。 */
export function enchantedReference(panel: Panel, effect?: WeaponEnchantment) {
  if (!effect?.physicalRate) return panel.referenceTotal;
  const physical = panel.parts.find((part) => part.damageType === 'physical');
  const extra = physical ? enchantmentBonus(physical, effect) : 0;
  return Math.floor(panel.rawTotal * WEAPON_REFERENCE_PANEL_RATE + extra);
}

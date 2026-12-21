import type { StatusType, WeaponEnchantment, WeaponPanelCatalog, WeaponScalingDamageType } from '@/types';
import type { WeaponRelicAddition } from './weaponRelics';
import { WEAPON_REFERENCE_PANEL_RATE } from './weaponPanel.ts';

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

/** 只加在附魔后的参考分项上，不改变武器本身的补正和战技各命中段的取值。 */
export function enchantmentBonus(type: WeaponScalingDamageType, enchantment?: WeaponEnchantment) {
  return enchantment?.damageType === type ? enchantment.attack * WEAPON_REFERENCE_PANEL_RATE : 0;
}

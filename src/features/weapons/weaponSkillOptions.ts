import type { WeaponSkillCatalog, WeaponSource } from '@/types';

export function getWeaponSkillSample(skill: WeaponSkillCatalog['skills'][number], familyId: number) {
  const variant = skill.variants?.find(({ families }) => families.includes(familyId));
  // 同名战技的不同动作组可以引用完全不同的攻击行，合计必须与分段一起切换。
  if (variant) return { ...skill, hits: variant.hits, fullHit: variant.fullHit };
  return skill.shared || skill.sampleFamilyId === familyId ? skill : undefined;
}

export function getWeaponSkillOptions(
  catalog: WeaponSkillCatalog,
  weaponId: number,
  level: number,
  cursed: boolean,
  source?: WeaponSource,
) {
  const weapon = catalog.weapons[weaponId];
  if (!weapon) return [];

  const ids = new Set<number>();
  if (!cursed && (!source || source === 'initial') && weapon.directArt !== null) ids.add(weapon.directArt);
  for (const pool of weapon.pools) {
    // 初始武器升级保留出击战技。入侵者 +2 可再强化，征兆的 +3 只使用风暴管束者。
    if (source === 'initial') continue;
    if (source === 'invader' && pool.level !== 2) continue;
    if (source === 'omen' && pool.tableId !== 1200) continue;
    // 普通强化保留已获得的战技。诅咒配置只查对应等级的掉落实例。
    if (pool.cursed !== cursed || (cursed ? pool.level !== level : pool.level > level)) continue;
    if (pool.tableId === -1) {
      ids.add(weapon.baseArt);
    } else {
      for (const skillId of catalog.pools[pool.tableId]) ids.add(skillId);
    }
  }
  return [...ids].map((id) => ({ value: id, label: catalog.skills[id].name }));
}

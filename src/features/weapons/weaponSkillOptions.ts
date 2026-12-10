import type { WeaponSkillCatalog } from '@/types';

export function getWeaponSkillOptions(catalog: WeaponSkillCatalog, weaponId: number, level: number, cursed: boolean) {
  const weapon = catalog.weapons[weaponId];
  if (!weapon) return [];

  const ids = new Set<number>();
  if (!cursed && weapon.directArt !== null) ids.add(weapon.directArt);
  for (const pool of weapon.pools) {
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

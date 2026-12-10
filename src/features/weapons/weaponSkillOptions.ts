import type { WeaponSkillCatalog } from '@/types';

export function getWeaponSkillOptions(catalog: WeaponSkillCatalog, weaponId: number, level: number, cursed: boolean) {
  const weapon = catalog.weapons[weaponId];
  if (!weapon) return [];

  const ids = new Set<number>();
  if (!cursed && weapon.directArt !== null) ids.add(weapon.directArt);
  for (const pool of weapon.pools) {
    // 强化保留已获得的战技。诅咒配置与普通配置分别取各自的实例引用。
    if (pool.cursed !== cursed || pool.level > level) continue;
    for (const skillId of catalog.pools[pool.tableId]) ids.add(skillId);
  }
  return [...ids].map((id) => ({ value: id, label: catalog.skills[id].name }));
}

import { WEAPON_CATEGORIES } from '@/features/weapons/weaponCategories';
import data from '@/data/zh-CN/rescue.json';

type Weapon = (typeof data.weapons)[number];
interface MotionSource {
  ids: number[];
  weapons: Weapon[];
}

export interface RescueRow {
  key: string;
  name: string;
  skill?: { id: number; name: string };
  weapons?: Weapon[];
  sources?: MotionSource[];
  differs?: boolean;
  base: number;
  hits: { id: number; rate: number; points: number; fixed?: number }[];
  alternatives?: number[];
  total: number | null;
}

export const rescue = data;
export const tiers = data.tiers.map((tier, i) => ({
  ...tier,
  name: ['一倒', '二倒', '三倒及以上'][i],
  blocks: i + 1,
}));

const variants: Record<number, string> = {
  33750000: '出击',
  33770000: '征兆',
  34000000: '普通',
  34750000: '复仇者出击',
};

export function weaponLabel(weapon: Weapon) {
  const source = variants[weapon.id];
  return source ? `${weapon.name}（${source}）` : weapon.name;
}

export const weaponsById = new Map(data.weapons.map((w) => [w.id, w]));
// 咒爪是唯一与同类武器基础值不同的家族，速查表按实际武器数据归组。
export const claw = weaponsById.get(21750000)!;
export const baseGroups = [...new Set(data.weapons.map((w) => w.base))]
  .sort((a, b) => b - a)
  .map((base) => {
    const types = new Set(data.weapons.filter((w) => w.base === base && w !== claw).map((w) => w.type));
    return {
      base,
      names: [...types]
        .sort((a, b) => a - b)
        .map((type) => WEAPON_CATEGORIES[type] + (type === claw.type ? `（${claw.name}除外）` : ''))
        .join('、'),
    };
  });
export const weaponOptions = data.weapons.map((w) => ({
  value: w.id,
  label: `${WEAPON_CATEGORIES[w.type]} · ${weaponLabel(w)}`,
}));
export const weaponTypes = Object.entries(WEAPON_CATEGORIES)
  .map(([key, name]) => {
    const value = Number(key);
    const weapons = data.weapons.filter((w) => w.type === value);
    return {
      value,
      name,
      weapons,
      options: weapons.map((w) => ({ value: w.id, label: weaponLabel(w) })),
      bases: [...new Set(weapons.map((w) => w.base))].join(' / '),
      hero: weapons.find((w) => w.hero)?.hero,
    };
  })
  .filter((type) => type.weapons.length);
const rates: Record<number, number> = data.rates;
const fixed: Record<number, number> = data.fixed;

// 每个攻击行先取整。固定值与倍率并存时，保留两个字段供核对。
function score(ids: number[], base: number) {
  const hits = ids.map((id) => ({
    id,
    rate: rates[id],
    points: Math.floor((base * rates[id]) / 100),
    fixed: fixed[id],
  }));
  const total = hits.some((hit) => hit.fixed) ? null : hits.reduce((n, hit) => n + hit.points, 0);
  return { base, hits, total };
}

// 同类武器逐个动作比较。攻击 ID 可能不同，保留各自的来源供搜索和展开核对。
export function weaponRows(weapons: Weapon[], useSpecial: boolean): RescueRow[] {
  const groups = new Map<string, { action: number; weapons: Weapon[]; sources: MotionSource[] }>();
  for (const weapon of weapons) {
    const index = useSpecial && weapon.special != null ? weapon.special : weapon.moves;
    for (const [action, ...ids] of data.modules[index]) {
      // 不能只比较取整后的合计，分段、顺序和每段的倍率都需要相同。
      const key = JSON.stringify([action, weapon.base, ids.map((id) => [rates[id], fixed[id]])]);
      let group = groups.get(key);
      if (!group) {
        group = { action, weapons: [], sources: [] };
        groups.set(key, group);
      }
      group.weapons.push(weapon);
      const source = group.sources.find((s) => s.ids.every((id, i) => id === ids[i]));
      if (source) source.weapons.push(weapon);
      else group.sources.push({ ids, weapons: [weapon] });
    }
  }

  return [...groups.values()]
    .sort((a, b) => a.action - b.action || b.weapons.length - a.weapons.length)
    .map(({ action, weapons: members, sources }) => ({
      key: `motion-${members[0].id}-${useSpecial}-${action}`,
      name: data.actions[action],
      weapons: members,
      differs: members.length !== weapons.length,
      sources,
      ...score(sources[0].ids, members[0].base),
    }));
}

// 同一战技先区分武器动作模组，再合并同基础值的武器。
export const skillRows: RescueRow[] = [];
export const skillWeapons = new Set<number>();
for (const { id, name, groups } of data.skills) {
  for (const [index, group] of groups.entries()) {
    const byBase = new Map<number, Weapon[]>();
    for (const family of group.weapons) {
      const weapon = weaponsById.get(family)!;
      skillWeapons.add(family);
      if (!byBase.has(weapon.base)) byBase.set(weapon.base, []);
      byBase.get(weapon.base)!.push(weapon);
    }
    for (const [base, weapons] of byBase) {
      for (const [label, attackId] of group.hits) {
        skillRows.push({
          key: `skill-${id}-${index}-${base}-${attackId}`,
          skill: { id, name },
          name: String(label),
          weapons,
          ...score([Number(attackId)], base),
        });
      }
    }
  }
}

export const catalystBase = data.weapons.find((w) => w.type === 57)!.base;
export const spellRows = data.spells.flatMap<RescueRow>(({ id, name, hits }) =>
  hits.map(([label, ...refs], index) => {
    const ids = refs.map(Number);
    // 海摩炮弹的弹体与爆炸可分别命中。其他同倍率的候选攻击行只取一次。
    const separateHits = id === 4080;
    return {
      key: `spell-${id}-${index}`,
      skill: { id, name },
      name: String(label),
      alternatives: separateHits ? [] : ids.slice(1),
      ...score(separateHits ? ids : ids.slice(0, 1), catalystBase),
    };
  }),
);

export function required(target: number, points: number | null) {
  return points ? Math.ceil(target / points) : null;
}

import type { NightfarerName, WeaponSource } from '@/types';

export type WeaponRelicKind = 'skill' | 'magic' | 'prayer';

export const WEAPON_RELIC_KINDS = ['skill', 'magic', 'prayer'] as const;
export const WEAPON_RELIC_KIND_LABELS: Readonly<Record<WeaponRelicKind, string>> = {
  skill: '战技',
  magic: '魔法',
  prayer: '祷告',
};

interface RelicDefinition {
  entryId: string;
  kind: WeaponRelicKind;
  targetId: number;
  targetName: string;
  allowedCharacters: readonly NightfarerName[];
}

// 仅收录已实装的出击改写。角色限制取自 AttachEffectParam.allow*，
// targetId 取自关联 SpEffectParam 的 startSwordArtsId 或 startMagicId，名称仅用于展示。
const DEFINITIONS: readonly RelicDefinition[] = [
  {
    entryId: '7122700',
    kind: 'skill',
    targetId: 200,
    targetName: '辉剑圆阵',
    allowedCharacters: ['追踪者', '守护者', '女爵', '执行者', '学者'],
  },
  {
    entryId: '7122800',
    kind: 'skill',
    targetId: 209,
    targetName: '重力',
    allowedCharacters: ['追踪者', '守护者', '无赖', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7122900',
    kind: 'skill',
    targetId: 214,
    targetName: '炎击',
    allowedCharacters: ['追踪者', '守护者', '女爵', '复仇者', '执行者', '学者', '送葬者'],
  },
  { entryId: '7123000', kind: 'skill', targetId: 207, targetName: '熔岩火浆', allowedCharacters: ['追踪者', '无赖'] },
  {
    entryId: '7123100',
    kind: 'skill',
    targetId: 216,
    targetName: '落雷',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7123200',
    kind: 'skill',
    targetId: 217,
    targetName: '雷击斩',
    allowedCharacters: ['追踪者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7123300',
    kind: 'skill',
    targetId: 201,
    targetName: '神圣刀刃',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  { entryId: '7123400', kind: 'skill', targetId: 208, targetName: '祈祷一击', allowedCharacters: ['无赖', '送葬者'] },
  {
    entryId: '7123500',
    kind: 'skill',
    targetId: 228,
    targetName: '毒雾',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7123600',
    kind: 'skill',
    targetId: 119,
    targetName: '双吻毒蛾',
    allowedCharacters: ['女爵', '执行者', '学者'],
  },
  {
    entryId: '7123700',
    kind: 'skill',
    targetId: 224,
    targetName: '血刃',
    allowedCharacters: ['女爵', '执行者', '学者'],
  },
  {
    entryId: '7123800',
    kind: 'skill',
    targetId: 606,
    targetName: '切腹',
    allowedCharacters: ['追踪者', '守护者', '执行者', '学者'],
  },
  {
    entryId: '7123900',
    kind: 'skill',
    targetId: 227,
    targetName: '寒气冻雾',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124000',
    kind: 'skill',
    targetId: 501,
    targetName: '冻霜踏地',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124100',
    kind: 'skill',
    targetId: 850,
    targetName: '白影诱惑',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124300',
    kind: 'skill',
    targetId: 700,
    targetName: '忍耐',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124400',
    kind: 'skill',
    targetId: 800,
    targetName: '碎步',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124500',
    kind: 'skill',
    targetId: 502,
    targetName: '风暴足',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124600',
    kind: 'skill',
    targetId: 600,
    targetName: '决心',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  { entryId: '7124700', kind: 'skill', targetId: 406, targetName: '箭雨', allowedCharacters: ['铁之眼'] },
  { entryId: '7360600', kind: 'magic', targetId: 4390, targetName: '魔法辉剑', allowedCharacters: ['隐士'] },
  { entryId: '7360900', kind: 'magic', targetId: 4430, targetName: '卡利亚大剑', allowedCharacters: ['隐士'] },
  { entryId: '7361200', kind: 'magic', targetId: 4610, targetName: '黑夜魔砾', allowedCharacters: ['隐士'] },
  { entryId: '7361300', kind: 'magic', targetId: 4800, targetName: '熔岩球', allowedCharacters: ['隐士'] },
  { entryId: '7362100', kind: 'magic', targetId: 4910, targetName: '责罚荆棘', allowedCharacters: ['隐士'] },
  { entryId: '7370300', kind: 'prayer', targetId: 6410, targetName: '黄金之怒', allowedCharacters: ['复仇者'] },
  { entryId: '7370400', kind: 'prayer', targetId: 6900, targetName: '雷电枪', allowedCharacters: ['复仇者'] },
  { entryId: '7370600', kind: 'prayer', targetId: 6001, targetName: '火焰啊！', allowedCharacters: ['复仇者'] },
  { entryId: '7370900', kind: 'prayer', targetId: 6820, targetName: '兽爪', allowedCharacters: ['复仇者'] },
  { entryId: '7371500', kind: 'prayer', targetId: 7000, targetName: '龙焰', allowedCharacters: ['复仇者'] },
];

const RELIC_OPTIONS = DEFINITIONS.map(({ targetName, ...definition }) => ({
  ...definition,
  label: `出击时，武器${WEAPON_RELIC_KIND_LABELS[definition.kind]}改为“${targetName}”`,
}));

export type WeaponRelicOption = (typeof RELIC_OPTIONS)[number] & { enabled: boolean };

// AttachEffectParam 互斥组 100，独立于战技改写的 200 组。只列出 SpEffectParam.stateInfo = 2101 的实装词条。
const WEAPON_ADDITIONS = [
  { value: '7120000', label: '出击时的武器，附加魔力属性攻击力', element: 'magic' },
  { value: '7120100', label: '出击时的武器，附加火属性攻击力', element: 'fire' },
  { value: '7120200', label: '出击时的武器，附加雷属性攻击力', element: 'lightning' },
  { value: '7120300', label: '出击时的武器，附加圣属性攻击力', element: 'holy' },
  { value: '7120400', label: '出击时的武器，附加异常状态冻伤', status: 'frostbite', base: 35 },
  { value: '7120500', label: '出击时的武器，附加异常状态中毒', status: 'poison', base: 35 },
  { value: '7120600', label: '出击时的武器，附加异常状态出血', status: 'bleed', base: 25 },
] as const;

export type WeaponRelicAddition = (typeof WEAPON_ADDITIONS)[number];

export interface WeaponRelicConfig {
  owner: NightfarerName;
  kind: WeaponRelicKind;
  options: readonly WeaponRelicOption[];
  additions: readonly WeaponRelicAddition[];
}

const INITIAL_WEAPON_RELICS: Readonly<Record<number, { owner: NightfarerName; kind: WeaponRelicKind }>> = {
  3750000: { owner: '追踪者', kind: 'skill' },
  18750000: { owner: '守护者', kind: 'skill' },
  1750000: { owner: '女爵', kind: 'skill' },
  23750000: { owner: '无赖', kind: 'skill' },
  21750000: { owner: '复仇者', kind: 'skill' },
  9750000: { owner: '执行者', kind: 'skill' },
  5750000: { owner: '学者', kind: 'skill' },
  11750000: { owner: '送葬者', kind: 'skill' },
  41750000: { owner: '铁之眼', kind: 'skill' },
  33750000: { owner: '隐士', kind: 'magic' },
  34750000: { owner: '复仇者', kind: 'prayer' },
};

const INITIAL = { value: 'initial', label: '出击携带', minLevel: 0 } as const;
const INVADER = { value: 'invader', label: '黑夜入侵者掉落', minLevel: 2 } as const;
const OMEN = { value: 'omen', label: '永夜玛利斯 · 征兆', minLevel: 3 } as const;

export function getWeaponSources(weaponId: number) {
  // 隐士的风暴管束者使用独立的近战手杖。两面初始盾和复仇者的指头圣印记没有入侵者掉落。
  if (weaponId === 33770000) return [OMEN];
  if (weaponId === 30750000 || weaponId === 32750000 || weaponId === 34750000) return [INITIAL];
  if (weaponId === 33750000) return [INITIAL, INVADER];
  // 13050000 仍有咒爪的普通和诅咒实例，但当前版本未启用复仇者入侵。
  if (weaponId === 21750000) return [INITIAL, OMEN];
  return INITIAL_WEAPON_RELICS[weaponId] ? [INITIAL, INVADER, OMEN] : [];
}

export function getWeaponRelicConfig(
  weaponId: number,
  source: WeaponSource | undefined,
): WeaponRelicConfig | undefined {
  if (source !== 'initial') return undefined;
  const initial = INITIAL_WEAPON_RELICS[weaponId];
  if (!initial) return undefined;
  return {
    ...initial,
    // 仅九把初始主武器可附加。隐士的手杖、复仇者的指头圣印记只能改写法术。
    additions: initial.kind === 'skill' ? WEAPON_ADDITIONS : [],
    options: RELIC_OPTIONS.map((option) => ({
      ...option,
      enabled: option.kind === initial.kind && option.allowedCharacters.includes(initial.owner),
    })),
  };
}

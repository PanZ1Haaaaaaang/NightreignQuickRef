import outOfRunEntries from '@/data/zh-CN/out-of-run-entries.json';
import type { EntryData, NightfarerName, WeaponSource } from '@/types';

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
  target: string;
  allowedCharacters: readonly NightfarerName[];
}

// AttachEffectParam 的 allow... 列；未命中的角色无法触发对应词条。
const DEFINITIONS: readonly RelicDefinition[] = [
  {
    entryId: '7122700',
    kind: 'skill',
    target: '辉剑圆阵',
    allowedCharacters: ['追踪者', '守护者', '女爵', '执行者', '学者'],
  },
  {
    entryId: '7122800',
    kind: 'skill',
    target: '重力',
    allowedCharacters: ['追踪者', '守护者', '无赖', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7122900',
    kind: 'skill',
    target: '炎击',
    allowedCharacters: ['追踪者', '守护者', '女爵', '复仇者', '执行者', '学者', '送葬者'],
  },
  { entryId: '7123000', kind: 'skill', target: '熔岩火浆', allowedCharacters: ['追踪者', '无赖'] },
  {
    entryId: '7123100',
    kind: 'skill',
    target: '落雷',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7123200',
    kind: 'skill',
    target: '雷击斩',
    allowedCharacters: ['追踪者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7123300',
    kind: 'skill',
    target: '神圣刀刃',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  { entryId: '7123400', kind: 'skill', target: '祈祷一击', allowedCharacters: ['无赖', '送葬者'] },
  {
    entryId: '7123500',
    kind: 'skill',
    target: '毒雾',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  { entryId: '7123600', kind: 'skill', target: '双吻毒蛾', allowedCharacters: ['女爵', '执行者', '学者'] },
  { entryId: '7123700', kind: 'skill', target: '血刃', allowedCharacters: ['女爵', '执行者', '学者'] },
  { entryId: '7123800', kind: 'skill', target: '切腹', allowedCharacters: ['追踪者', '守护者', '执行者', '学者'] },
  {
    entryId: '7123900',
    kind: 'skill',
    target: '寒气冻雾',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124000',
    kind: 'skill',
    target: '冻霜踏地',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124100',
    kind: 'skill',
    target: '白影诱惑',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124300',
    kind: 'skill',
    target: '忍耐',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124400',
    kind: 'skill',
    target: '碎步',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124500',
    kind: 'skill',
    target: '风暴足',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  {
    entryId: '7124600',
    kind: 'skill',
    target: '决心',
    allowedCharacters: ['追踪者', '守护者', '女爵', '无赖', '复仇者', '执行者', '学者', '送葬者'],
  },
  { entryId: '7124700', kind: 'skill', target: '箭雨', allowedCharacters: ['铁之眼'] },
  { entryId: '7360600', kind: 'magic', target: '魔法辉剑', allowedCharacters: ['隐士'] },
  { entryId: '7360900', kind: 'magic', target: '卡利亚大剑', allowedCharacters: ['隐士'] },
  { entryId: '7361200', kind: 'magic', target: '黑夜魔砾', allowedCharacters: ['隐士'] },
  { entryId: '7361300', kind: 'magic', target: '熔岩球', allowedCharacters: ['隐士'] },
  { entryId: '7361500', kind: 'magic', target: '辉石冰块', allowedCharacters: ['隐士'] },
  { entryId: '7361800', kind: 'magic', target: '重力球', allowedCharacters: ['隐士'] },
  { entryId: '7362100', kind: 'magic', target: '责罚荆棘', allowedCharacters: ['隐士'] },
  { entryId: '7370000', kind: 'prayer', target: '恩惠赐福', allowedCharacters: ['复仇者'] },
  { entryId: '7370200', kind: 'prayer', target: '熔炉百相之角', allowedCharacters: ['复仇者'] },
  { entryId: '7370300', kind: 'prayer', target: '黄金之怒', allowedCharacters: ['复仇者'] },
  { entryId: '7370400', kind: 'prayer', target: '雷电枪', allowedCharacters: ['复仇者'] },
  { entryId: '7370500', kind: 'prayer', target: '雷击', allowedCharacters: ['复仇者'] },
  { entryId: '7370600', kind: 'prayer', target: '火焰啊！', allowedCharacters: ['复仇者'] },
  { entryId: '7370800', kind: 'prayer', target: '黑焰', allowedCharacters: ['复仇者'] },
  { entryId: '7370900', kind: 'prayer', target: '兽爪', allowedCharacters: ['复仇者'] },
  { entryId: '7371200', kind: 'prayer', target: '蝇群', allowedCharacters: ['复仇者'] },
  { entryId: '7371500', kind: 'prayer', target: '龙焰', allowedCharacters: ['复仇者'] },
];

const ENTRIES = new Map((outOfRunEntries as EntryData[]).map((entry) => [entry.entry_id, entry]));

const RELIC_OPTIONS = DEFINITIONS.map((definition) => {
  const entry = ENTRIES.get(definition.entryId);
  return {
    ...definition,
    label: `出击时，武器${WEAPON_RELIC_KIND_LABELS[definition.kind]}改为“${definition.target}”`,
    implemented: !entry?.tags?.includes('未实装') && definition.allowedCharacters.length > 0,
  };
}).filter((option) => option.implemented);

export type WeaponRelicOption = (typeof RELIC_OPTIONS)[number] & { enabled: boolean };

export interface WeaponRelicConfig {
  owner: NightfarerName;
  kind: WeaponRelicKind;
  options: readonly WeaponRelicOption[];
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
    options: RELIC_OPTIONS.map((option) => ({
      ...option,
      enabled: option.implemented && option.kind === initial.kind && option.allowedCharacters.includes(initial.owner),
    })),
  };
}

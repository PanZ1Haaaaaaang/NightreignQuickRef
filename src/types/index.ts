import type { TerrainKey } from '@/config/terrainConfig';

// 定义数据接口
export interface DodgeAnimation {
  id: string;
  name: string;
  invincibility: [start: number, end: number] | null;
  enhancedInvincibility: [start: number, end: number] | null;
  cancelFrames: Partial<Record<number, number>>;
}

export interface DodgeFlagType {
  id: number;
  name: string;
  meaning: string;
  cancelLabel?: string;
}

export interface DodgeFrameData {
  sourceFrameRate: number;
  flagTypes: DodgeFlagType[];
  animations: DodgeAnimation[];
}

export interface EntryData {
  entry_id: string;
  entry_name: string;
  entry_type?: string | null;
  explanation: string | null;
  superposability?: string | null;
  talisman?: string;
  notes?: string | null;
  /** 词条名称/词条类型栏要展示的标签，如「未实装」 */
  tags?: string[];
  /** 「局内-潜在能力」的潜在能力池：normal / purple / night1 / night1b / night2 */
  pools?: string[];
  /** 词条图标，取自 AttachEffectParam.statusIconId。 */
  statusIconId?: number;
  /** 局内武器词条的握持限制，对应 AttachEffectParam.isPersistentEffect = 0。 */
  requiresWielding?: boolean;
  /** 护符词条的分类：属性抗性类 / 增伤类 / 杂项类 / 其他 */
  category?: string;
  /** 护符的额外掉落来源，如「魔法师塔」 */
  dropSources?: string[];
}

// Boss数据接口
export interface BossData {
  id: number;
  name: string;
  /** NightBossMenuParam.bossIconId，同一场战斗的不同阶段共用头像。 */
  icons: { normal?: number; everdark?: number };
  baseHealth: number | string;
  /** 普通形态的额外缩放（会显示在括号里，如头领的 ×3.75）；缺省视为 1 */
  baseHealthMultiplier?: number | number[];
  /** DLC 全局缩放（仅两支 DLC 夜王使用，参与计算但不显示） */
  dlcMultiplier?: number;
  /** 单人/双人/三人的人数倍率覆盖（默认 [1,2,3]，来自 MultiPlayCorrectionParam） */
  basePlayerMultipliers?: number[];
  nightreignHealth: number | string;
  /** 永夜王倍率（[Everdark Sovereign Scaling] 等，永夜列照此显示；支持多个因子数组） */
  nightreignHealthMultiplier: number | number[] | string;
  /** 永夜王血量列的人数倍率覆盖（默认 [1,2,3]） */
  nightreignPlayerMultipliers?: number[];
  /**
   * 深夜模式基础额外血量倍率（深度 1~5，相对当前普通血量）。
   * DLC 夜王还要再乘 deepNightDlcMultiplier（0.8）。
   */
  deepNightHealthMultipliers?: number[];
  /** 深夜 DLC 归一化系数（0.8），与 deepNightHealthMultipliers 相乘；无 DLC 的行不填 */
  deepNightDlcMultiplier?: number;
  /** 深夜档位说明，如 "4a" */
  deepNightTier?: string;
  /** 深夜倍率的额外说明（机制特例、数据来源等） */
  deepNightNote?: string;
  normalAbsorption: number | string;
  slashAbsorption: number | string;
  strikeAbsorption: number | string;
  pierceAbsorption: number | string;
  magicAbsorption: number | string;
  fireAbsorption: number | string;
  lightningAbsorption: number | string;
  holyAbsorption: number | string;
  poisonResistance: number | string;
  scarletRotResistance: number | string;
  bleedResistance: number | string;
  deathBlightResistance: number | string;
  frostResistance: number | string;
  sleepResistance: number | string;
  madnessResistance: number | string;
}

// 野生Boss数据接口
export interface WildBossData {
  name: string;
  normal: number;
  strike: number;
  slash: number;
  pierce: number;
  magic: number;
  fire: number;
  lightning: number;
  holy: number;
  basePoise: number | string;
  bleed: number | string;
  poison: number | string;
  scarletRot: number | string;
  frost: number | string;
  location: string;
}

// 圆桌厅堂人物数据接口
export interface CharacterData {
  name: string;
  normal: number;
  strike: number;
  slash: number;
  pierce: number;
  magic: number;
  fire: number;
  lightning: number;
  holy: number;
  basePoise: number | string;
  bleed: number | string;
  poison: number | string;
  scarletRot: number | string;
  frost: number | string;
  sleep: number | string;
  madness: number | string;
  deathBlight: number | string;
  location: string;
}

// ===== 官方更新公告（src/data/news/） =====

/** 公告分类：更新文件 / 规则文件 / DLC / 其他通知 */
export type NewsCategory = 'update' | 'regulation' | 'dlc' | 'notice';

/**
 * 公告正文块：按官网原文的段落结构逐块录入（保留原文，不做二次改写），
 * 后续加翻译时按块对应即可。
 * - section：原文 h1 级大标题
 * - subsection：原文 h2/h3/h4 级小标题
 * - label：原文里加粗的独立行（角色名、対象プラットフォーム等）
 * - p：正文段落
 * - ul：列表（items 里的对象形式表示带缩进子项）
 * - kv：键值行（如 App Ver. 1.03.4）
 * - image：原文配图（直接引用官网图床，懒加载）
 */
export type NewsListItem = string | { text: string; sub: string[]; tail?: string };

export type NewsBlock =
  | { type: 'section'; text: string }
  | { type: 'subsection'; text: string }
  | { type: 'label'; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: NewsListItem[] }
  | { type: 'kv'; items: Array<{ label: string; value: string }> }
  | { type: 'image'; src: string; alt?: string };

/** 公告索引项（列表页只要这些字段，正文按需单独加载） */
export interface NewsAnnouncementMeta {
  /** 文件名，对应 src/data/news/<id>.json，如 "260918_1" */
  id: string;
  /** 发布日期，格式 YYYY.MM.DD */
  date: string;
  category: NewsCategory;
  /** 原文标题 */
  title: string;
}

/** src/data/news/index.json */
export interface NewsIndexData {
  /** 官方公告列表页 */
  source: string;
  announcements: NewsAnnouncementMeta[];
}

/** 单篇公告正文 */
export interface NewsArticle extends NewsAnnouncementMeta {
  /** 官网原文链接 */
  sourceUrl: string;
  /** 原文语言，如 "ja" */
  lang?: string;
  blocks: NewsBlock[];
}

/**
 * 公告译文正文（src/data/news/zh-CN/<id>.json）。
 * 结构与原文 blocks 完全一致（同顺序、同类型），只把文案换成中文；
 * 渲染器不区分原文/译文，直接按 blocks 渲染。标题不放在这里，见 NewsTitleMap。
 */
export interface NewsTranslation {
  /** 译者/校对署名（可选，会显示在文章头部） */
  translator?: string;
  blocks: NewsBlock[];
}

/**
 * src/data/news/zh-CN/index.json：
 * 公告 id → 中文标题。列表页只加载这一份小文件就能显示中文标题，
 * 不用为了标题把 20 篇正文都拉下来；没有条目的公告回退显示原文标题。
 */
export interface NewsTitleMap {
  titles: Record<string, string>;
}

// 词条类型颜色映射
export const typeColorMap: Record<string, string> = {
  // 局外词条
  能力值: 'blue',
  攻击力: 'red',
  '技艺/绝招': 'orange',
  '魔法/祷告': 'purple',
  减伤率: 'default',
  对异常状态的抵抗力: 'cyan',
  恢复: 'lime',
  行动: 'geekblue',
  队伍成员: 'magenta',
  仅限特定角色: 'gold',
  仅限特定武器: 'volcano',
  '出击时的武器（战技）': 'geekblue',
  '出击时的武器（魔法）': 'purple',
  '出击时的武器（祷告）': 'yellow',
  '出击时的武器（附加）': 'blue',
  出击时的道具: 'orange',
  场地环境: 'green',
  专属遗物: 'magenta',
  武器固有: 'cyan',
  // 局内词条
  庇佑: 'purple',
  不甘: 'volcano',
  额外效果: 'cyan',
  武器属性: 'geekblue',
  附加异常状态: 'yellow',
  强化: 'magenta',
  特殊事件: 'green',
  // 道具效果分类
  圣杯瓶: 'red',
  采集: 'green',
  道具: 'cyan',
  苔药: 'orange',
  露滴: 'purple',
  壶: 'blue',
  飞刀: 'volcano',
  石: 'geekblue',
  香: 'magenta',
  油脂: 'gold',
  // 深夜模式词条
  '出击时的道具(结晶露滴)': 'green',
  '减益(减伤率)': 'magenta',
  '减益(能力值)': 'red',
  '减益(行动)': 'geekblue',
  // 深夜模式局内词条
  '减益(恢复)': 'volcano',
  特殊效果: 'cyan',
  法术触媒专属: 'purple',
  盾牌专属: 'magenta',
  弓弩专属: 'volcano',
};

// ===== 渡夜者等级与属性 =====

/** src/data/character-info 中每一级的能力点与能力值。 */
export interface CharacterLevelData {
  等级: number;
  生命力: number;
  集中力: number;
  耐力: number;
  力气: number;
  灵巧: number;
  智力: number;
  信仰: number;
  感应: number;
  总点数: number;
  增加点数: number;
  HP: number;
  FP: number;
  ST: number;
}

export type CharacterDetailData = Partial<Record<NightfarerName, CharacterLevelData[]>>;

export type NightfarerStat = '生命' | '集中' | '耐力' | '力气' | '灵巧' | '智力' | '信仰' | '感应';
export type NightfarerStats = Record<NightfarerStat, number>;

export interface NightfarerLevel15 {
  row: CharacterLevelData;
  stats: NightfarerStats;
}

// ===== 泪滴转职与利普拉交易 =====

/** 泪滴转职词条（局外词条 6640000~6647500）：boost/reduce 为 Lv12 满值的属性增减 */
export interface TeardropAffix {
  /** 局外词条 id */
  entryId: string;
  /** 原文词条名，如「【追踪者】提升智力、信仰，但降低力气、灵巧」 */
  name: string;
  /** 提升的属性 → 数值 */
  boost: Partial<NightfarerStats>;
  /** 降低的属性 → 数值（正数） */
  reduce: Partial<NightfarerStats>;
  /** Lv1 的属性增减（带符号） */
  level1: Partial<NightfarerStats>;
  /** 词条原文说明（等级 1 → 12 的变化） */
  explanation: string;
}

/** 单个渡夜者的泪滴转职数据 */
export interface TeardropCharacter {
  name: NightfarerName;
  /** Lv15 基础属性，key 为属性名（生命/集中/耐力/力气/灵巧/智力/信仰/感应） */
  base: NightfarerStats;
  /** 该角色的两条泪滴转职词条 */
  affixes: TeardropAffix[];
}

/** 利普拉的交易（平衡律法）提供的基础属性预设 */
export interface TeardropLipulaOption {
  key: string;
  /** 如「力气变强」 */
  name: string;
  /** 游戏内交易选项文字 */
  desire: string;
  stats: NightfarerStats;
}

export interface TeardropConversionData {
  /** 属性展示顺序 */
  attributes: NightfarerStat[];
  meta: {
    /** 基础属性所在等级 */
    baseLevel: number;
    /** 词条达到满值的等级 */
    affixMaxLevel: number;
    sourceNote: string;
  };
  characters: TeardropCharacter[];
}

// ===== 掉落池（src/data/zh-CN/drop-pools.json） =====

/** 球选项里一个槽位的掉落类型（解包按物品表判定；12 个基池 + 特殊槽位） */
export type DropKind =
  | 'blueWeapon'
  | 'blueChar'
  | 'purpleWeapon'
  | 'purpleChar'
  | 'redWeapon'
  | 'redChar'
  | 'goldWeapon'
  | 'goldChar'
  | 'narrowBlueWeapon'
  | 'narrowBlueChar'
  | 'narrowPurpleWeapon'
  | 'narrowRedWeapon'
  | 'blueStaff'
  | 'purpleStaff'
  | 'redStaff'
  | 'blueMagicWeapon'
  | 'purpleMagicWeapon'
  | 'redMagicWeapon'
  | 'blueMixedWeapon'
  | 'purpleMixedWeapon'
  | 'goldWeaponItem'
  | 'tear'
  | 'goods'
  | 'buff'
  | 'accessory'
  | 'wending'
  | 'flameWeapon'
  | 'specialBuff'
  | 'weaponItem'
  | 'redWeaponItem'
  | 'forgeStone'
  | 'rune1w'
  | 'rune2w'
  | 'rune3w';

/**
 * 掉落段（紧凑数组，控制 JSON 体积）：[百分比, 掉落类型, 潜在能力池?, note?, detail?, luck?]
 * - kind 的标签文字在 `meta.kinds`
 * - 第三项仅 buff 段有：normal / purple / night1 / night1b / night2（见 config/potentialPoolConfig.ts）
 * - 第四项 note：元素变体（出血 / 冻伤 / 火焰…）、护符分类、特殊效果名等，部分 kind 会把它当标签
 * - 第五项 detail：悬停说明，如池内拆分比例或条目范围
 * - 第六项 luck：1 = 该槽位受「观察力」影响（解包 ItemLotParam_enemy 的 enableLuck），观察力越高权重越高
 * - 第七项 statusIconId：特殊效果的 SpEffectParam.iconId
 */
export type DropSegment = [
  percent: number,
  kind: string,
  pool?: string | null,
  note?: string,
  detail?: string | null,
  luck?: 1 | null,
  statusIconId?: number,
];

export interface DropOption {
  id: number;
  /** 该选项的槽位分布（权重占比，合计 100） */
  segments: DropSegment[];
}

// ===== 黑焰烧血机制（src/data/zh-CN/black-flame.json） =====

export interface BlackFlameRow {
  /** SpEffectParam 编号 */
  id: string;
  name: string;
  type: '黑焰' | '死亡灼烧';
  /** 每跳伤害：最大生命百分比 + 固定值 */
  tick: string;
  interval: string;
  duration: string;
  note: string;
}

export interface BlackFlameMaxHpRow {
  id: string;
  source: string;
  effect: string;
  duration: string;
  note: string;
}

export interface BossHpEffectRow {
  id: string;
  source: string;
  nightlordIconId?: number;
  effect: string;
  duration: string;
  note: string;
}

export interface BlackFlameData {
  meta: { source: string; verified: string; note: string };
  intro: string;
  rows: BlackFlameRow[];
  maxHp: { intro: string; rows: BlackFlameMaxHpRow[] };
  bossEffects: { intro: string; rows: BossHpEffectRow[] };
}
// ===== 永夜利普拉技能（src/data/zh-CN/everdark-lipula-skills.json） =====

export interface LipulaSkill {
  key: string;
  title: string;
  desc: string;
  values?: string[];
}

export interface LipulaSkillNote {
  title: string;
  desc: string;
}

export interface LipulaSkillsData {
  meta: { title: string; source: string };
  skills: LipulaSkill[];
  notes: LipulaSkillNote[];
}

// ===== 武器补正适配度（src/data/zh-CN/weapon-scaling.json） =====

export type WeaponScalingCurve = 'physical' | 'elemental';
export type WeaponScalingDamageType = 'physical' | 'magic' | 'fire' | 'lightning' | 'holy';
export type WeaponScalingStat = 'str' | 'dex' | 'int' | 'faith' | 'arc';

// ===== 武器面板（Smithbox 参数索引） =====

export type WeaponPanelStat = Extract<NightfarerStat, '力气' | '灵巧' | '智力' | '信仰' | '感应'>;

type WeaponParamDamage = 'Physics' | 'Magic' | 'Fire' | 'Thunder' | 'Dark';
type ReinforceParamDamage = 'physics' | 'magic' | 'fire' | 'thunder' | 'dark';
type WeaponParamStat = 'Strength' | 'Agility' | 'Magic' | 'Faith' | 'Luck';
type ElementCorrectStat = Exclude<WeaponParamStat, 'Agility'> | 'Dexterity';
type WeaponPanelCurveStage = 0 | 1 | 2 | 3 | 4;
export type WeaponCurve = Record<
  `${'stageMaxVal' | 'stageMaxGrowVal' | 'adjPt_maxGrowVal'}${WeaponPanelCurveStage}`,
  number
>;

type WeaponPanelWeaponParam = Record<
  | `attackBase${WeaponParamDamage}`
  | `correctType_${WeaponParamDamage}`
  | `correct${WeaponParamStat}`
  | 'staminaGuardDef',
  number
> & { reinforceTypeId: number; attackElementCorrectId: number; atkAttribute: number; atkAttribute2: number };

type WeaponPanelReinforceParam = Record<
  | `${ReinforceParamDamage}AtkRate`
  | `correct${WeaponParamStat}Rate`
  | 'maxReinforceLevel'
  | 'baseAtkRate'
  | 'correctSpellScalingRate'
  | 'staminaGuardDefRate',
  number
>;

type WeaponPanelElementCorrectParam = Record<
  | `is${ElementCorrectStat}Correct_by${WeaponParamDamage}`
  | `overwrite${ElementCorrectStat}CorrectRate_by${WeaponParamDamage}`
  | `Influence${ElementCorrectStat}CorrectRate_by${WeaponParamDamage}`,
  number
>;

interface WeaponBuildupParam {
  status: StatusType;
  curveId: number;
  /** 按相对强化等级索引，已计入初始品质对应的效果偏移。 */
  baseByLevel: readonly number[];
}

export interface WeaponPanelParameters {
  weapons: Readonly<Record<number, WeaponPanelWeaponParam>>;
  scalingGrades: Readonly<Record<'S' | 'A' | 'B' | 'C' | 'D' | 'E', number>>;
  buildup: Readonly<Partial<Record<number, readonly WeaponBuildupParam[]>>>;
  reinforcements: Readonly<Record<number, WeaponPanelReinforceParam>>;
  attackElementCorrections: Readonly<Record<number, WeaponPanelElementCorrectParam>>;
  /** 完整参数索引自带曲线，站内图鉴使用独立的共用曲线数据。 */
  curves?: Readonly<Record<number, WeaponCurve>>;
}

interface WeaponPanelCatalogRow extends WeaponPanelWeaponParam {
  familyId: number;
  affinity:
    | 'none'
    | 'fire'
    | 'lightning'
    | 'holy'
    | 'magic'
    | 'cold'
    | 'poison'
    | 'blood'
    | 'occult'
    | 'rot'
    | 'sleep'
    | 'madness';
  name: string;
  wepType: number;
  rarity: 0 | 1 | 2 | 3;
  iconId: number;
  enableGuard: number;
  physGuardCutRate: number;
  magGuardCutRate: number;
  fireGuardCutRate: number;
  thunGuardCutRate: number;
  darkGuardCutRate: number;
  levels: readonly number[];
  cursedInstances: readonly { instanceId: number; level: number }[];
}

export interface WeaponPanelCatalog extends WeaponPanelParameters {
  meta: { regulation: string; familyCount: number; variantCount: number; source: string };
  families: Readonly<Record<number, readonly number[]>>;
  /** EquipParamWeapon.spAttribute 按编号分组，未列出的武器行取 0。 */
  spAttributes: Readonly<Record<number, readonly number[]>>;
  weapons: Readonly<Record<number, WeaponPanelCatalogRow>>;
}

/** 同一武器家族的出击装备、灾域掉落和永夜玛利斯战专用装备。 */
export type WeaponSource = 'initial' | 'invader' | 'omen';

export interface WeaponSpellHit {
  name: string;
  base: Partial<Record<DamageType, number>>;
  attackIds: readonly number[];
}

export interface WeaponSpellCatalog {
  meta: { regulation: string };
  weapons: Readonly<
    Record<
      number,
      {
        first: number;
        directSecond: number | null;
        pools: readonly { tableId: number; level: number; cursed: boolean }[];
      }
    >
  >;
  pools: Readonly<Record<number, readonly number[]>>;
  spells: Readonly<
    Record<
      number,
      {
        name: string;
        fp: number;
        loopFp?: number;
      } & (
        | { hits: readonly WeaponSpellHit[] }
        | { support: true }
        | { mist: { effectId: number; hp: number; interval: number; duration: number } }
      )
    >
  >;
}

export interface WeaponSkillHit {
  name: string;
  variant: 'projectile' | 'reference' | 'alternate' | 'sequence' | 'direct';
  behaviorId: number;
  attackId: number;
  subCategories: readonly number[];
  atkAttribute: number;
  bulletId?: number;
  bulletChain?: readonly number[];
  motion: Partial<Record<WeaponScalingDamageType, number>>;
  base: Partial<Record<WeaponScalingDamageType, number>>;
  weaponAttackBonus?: Partial<Record<WeaponScalingDamageType, number>>;
  correctionId: number;
  baseOnly?: boolean;
  weaponStatusRate?: number;
  damageOverTime?: {
    effectId: number;
    changeHpRate: number;
    changeHpPoint: number;
    effectEndurance: number;
    motionInterval: number;
  };
}

export interface WeaponEnchantment {
  duration: number;
  effectIds: readonly number[];
  spAttribute: number;
  branch?: '轻击' | '重击';
  blessing?: boolean;
  flat?: { type: WeaponScalingDamageType; power: number };
  buildup?: { status: StatusType; amount: number; effectId: number };
  /** AttackPowerRate 作用于武器分项，AttackRate 在伤害结算时生效。 */
  physicalRate?: number;
  damageRate?: number;
  criticalRate?: number;
  guard?: { weaponType: number; staminaRate: number; hardnessRate: number };
}

interface WeaponSkillSequence {
  label: string;
  attackIds: readonly number[];
}

export interface WeaponSkillCatalog {
  meta: { regulation: string };
  weapons: Readonly<
    Record<
      number,
      {
        baseArt: number;
        directArt: number | null;
        previewArt?: number;
        pools: readonly { tableId: number; level: number; cursed: boolean; instanceIds: readonly number[] }[];
      }
    >
  >;
  pools: Readonly<Record<number, readonly number[]>>;
  skills: Readonly<
    Record<
      number,
      {
        name: string;
        fp: number;
        followupFp: number;
        branchCosts?: readonly { label: string; cost: number }[];
        noSkill?: boolean;
        sampleFamilyId?: number;
        shared?: boolean;
        metrics?: Readonly<Record<string, string>>;
        source?: string;
        variants?: readonly {
          families: readonly number[];
          hits: readonly WeaponSkillHit[];
          fullHit?: WeaponSkillSequence;
        }[];
        description?: string;
        followupLabel?: string;
        hits?: readonly WeaponSkillHit[];
        note?: string;
        fullHit?: WeaponSkillSequence;
        enchantments?: readonly WeaponEnchantment[];
        buff?: {
          behaviorId: number;
          bulletId: number;
          attackId: number;
          effectId: number;
          duration: number;
          attackRate: number;
          damageTakenRate: number;
        };
      }
    >
  >;
  attackElementCorrections: WeaponPanelParameters['attackElementCorrections'];
}

interface WeaponScalingDamageLayout {
  base: Partial<Record<WeaponScalingDamageType, number>>;
  curves?: Partial<Record<WeaponScalingDamageType, WeaponScalingCurve>>;
}

export interface WeaponScalingRow {
  name: string;
  /** 特殊武器对应的图鉴家族 ID，普通武器类别没有对应的单把武器。 */
  familyId?: number;
  poise: string;
  physical?: string;
  elemental?: string;
  status?: string;
  note?: string;
  /** 武器类别，如短剑 / 槌 / 矛 */
  category?: string;
  /** 特殊武器按质变 key 直接给出的五维补正（力/敏/智/信/感） */
  specialAffinities?: Record<string, number[]>;
  /** 存在独立参数但尚未确认获取途径的质变，仅供查阅 */
  parameterOnlyAffinities?: Record<string, number[]>;
  /** 按质变 key 记录基础攻击力分项和有别于默认规则的曲线 */
  damageLayouts?: Record<string, WeaponScalingDamageLayout>;
  /** 各伤害分项参与补正的属性，省略时使用全部武器补正 */
  damageStats?: Partial<Record<WeaponScalingDamageType, WeaponScalingStat[]>>;
  /** 数据尚待确认的特殊武器 */
  pending?: boolean;
}

export interface WeaponScalingData {
  meta: {
    title: string;
    author: string;
    note: string;
  };
  weapons: WeaponScalingRow[];
  startingWeaponNotes: string[];
  affinityNotes: string[];
}

// ===== 异常值（src/data/zh-CN/ailments.json） =====

export interface AilmentEffect {
  name: string;
  desc: string;
}

export interface AilmentWeaponRow {
  type: string;
  tier1: string;
  tier2: string;
  tier3: string;
}

export interface AilmentData {
  meta: { title: string; author: string; note: string };
  effects: AilmentEffect[];
  sensing: {
    title: string;
    formula: string;
    serpentFormula: string;
    desc: string;
    note: string;
  };
  weaponRows: AilmentWeaponRow[];
  exceptions: string[];
  otherRows: { name: string; value: string }[];
  skillRows: { name: string; value: string }[];
}

// ===== 即死与骤死（src/data/zh-CN/instant-death.json） =====

export interface InstantDeathProbabilityRow {
  hp: string;
  t1: number;
  t2: number;
  t3: number;
  t4: number;
}

export interface InstantDeathEnemyRow {
  id: string;
  place: string;
  enemy: string;
  tier: string;
  note?: string;
}

export interface InstantDeathData {
  meta: { title: string; author: string; url: string };
  notes: string[];
  probability: Record<'普通即死' | '高级即死', { desc: string; rows: InstantDeathProbabilityRow[] }>;
  enemyRows: InstantDeathEnemyRow[];
}

// ===== 仇恨机制（src/data/zh-CN/aggro.json、spell-aggro.json） =====

export type AggroRow = [
  name: string,
  impulse: number | null,
  base: number | null,
  hits: number | null,
  total: number | null,
  icon?: { character: NightfarerName; kind: AbilityKind },
];

export interface AggroData {
  meta: {
    title: string;
    author: string;
    articleUrl: string;
    videoUrl: string;
    unpackerUrl: string;
  };
  intro: string[];
  details: {
    title: string;
    time: number;
    table?: { headers: [string, string]; rows: [string, string][] };
    notes: string[];
  }[];
  /** [冲击力, 仇恨值, 效果, 示例] */
  impulseTable: (number | string)[][];
  weaponTable: [string, number][];
  skillHighlights: [string, string][];
  characterRows: AggroRow[];
  miscRows: AggroRow[];
}

export interface AggroSpellData {
  spells: AggroRow[];
  incantations: AggroRow[];
}

// ===== 执行者弹刀 / 开刃（src/data/zh-CN/executor-parry.json） =====

export interface ExecutorParryFrameRow {
  action: string;
  window: string;
  time: string;
  next: string;
  note: string;
}

export interface ExecutorParryImpactRow {
  impact: string;
  example: string;
  anim: string;
  accum: string;
}

export interface ExecutorParryOtherRow {
  action: string;
  accum: string;
}

export interface ExecutorParryData {
  meta: { title: string; author: string; frameBase: number; appVersion: string; url: string };
  intro: string[];
  basics: { label: string; value: string; note?: string }[];
  basicsNote: string;
  frameRows: ExecutorParryFrameRow[];
  frameNote: string;
  shakerNotes: string[];
  comboNotes: string[];
  blade: {
    summary: string;
    effect: string;
    rows: ExecutorParryImpactRow[];
    otherRows: ExecutorParryOtherRow[];
  };
  conclusions: string[];
}

// ===== 渡夜者能力 / 技艺 / 绝招（src/data/zh-CN/nightfarer-skills.json） =====

export type DamageType = 'standard' | 'strike' | 'slash' | 'pierce' | 'magic' | 'fire' | 'lightning' | 'holy';

export type StatusType = 'poison' | 'scarletRot' | 'bleed' | 'frostbite' | 'sleep' | 'madness' | 'deathBlight';

export type AbilityKind = 'passive' | 'skill' | 'ultimate';

export type NightfarerName =
  | '追踪者'
  | '守护者'
  | '无赖'
  | '女爵'
  | '隐士'
  | '铁之眼'
  | '执行者'
  | '复仇者'
  | '学者'
  | '送葬者';

export interface NightfarerSkillRow {
  character: string;
  /** 形如「技艺：钩爪射击」 */
  skill: string;
  base: string;
  scaling: string;
  poise: string;
  /** 分支、不同距离或家人的示例值分列，避免被当作一次攻击合算。 */
  rescue: string | { label: string; value: number | string }[];
  note: string;
}

export interface NightfarerSkillData {
  meta: { title: string; author: string; version: string; patchNote?: string };
  rows: NightfarerSkillRow[];
}

export interface ItemEffect {
  name: string;
  effect: string;
  singleGridQty: string;
  type: string;
  region?: string;
  /** 对应 src/assets/Goods 下的图片文件名，不含扩展名。s900001 至 s900013 为采集物和交互点的站内编号。 */
  image?: string;
}

// ===== 学者携物知识（src/data/zh-CN/scholar-item-knowledge.json） =====

export interface ScholarItem {
  name: string;
  lv1: string;
  lv2: string;
  lv3: string;
  usePoints?: string;
  upgrade?: string;
  /** 物品图标，后续补图时填 */
  image?: string;
}

export interface ScholarCategory {
  key: string;
  name: string;
  usePoints: string;
  upgrade: string;
  items: ScholarItem[];
}

export interface ScholarKnowledgeData {
  meta: { source: string; author: string; url: string; version: string; damageNote?: string; stoneNote?: string };
  intro: string[];
  categories: ScholarCategory[];
}

// ===== 冲击力机制（src/data/zh-CN/impulse.json） =====

export interface ImpulseRow {
  /** 冲击力编号（0~12，12 为废案） */
  level: number;
  effect: string;
  /** 玩家模型硬直动画编号区间 */
  anim: string;
  /** 到可翻滚的帧数（无硬直为 null） */
  roll: number | null;
  /** 到可使用战技的帧数（无硬直为 null） */
  skill: number | null;
  /** 硬直动画无敌帧 */
  invuln: string;
  examples: string;
  interrupt: string;
  /** 是否无视韧性系统强制产生硬直（受击方为玩家时） */
  ignorePoise: boolean;
}

export interface ImpulseData {
  meta: { source: string; videoUrl: string };
  notes: string[];
  rows: ImpulseRow[];
}

// ===== 大盾页「防御强度机制」（src/data/zh-CN/guard-boost-mechanics.json） =====

export interface GuardMechanicEntry {
  name: string;
  type: '1类' | '2类';
  effect: string;
  source: '解包' | '社区';
}

export interface GuardMechanicData {
  meta: { source: string; verifiedAt: string };
  intro: string;
  types: { key: string; desc: string }[];
  calculation: {
    formula: string;
    example: string;
    examples: { setup: string; result: string }[];
  };
  entries: GuardMechanicEntry[];
  upgrade: { note: string; columns: string[]; rows: string[][] };
  notes: { title: string; desc: string }[];
}

// ===== 黑夜入侵者武器词条（src/data/zh-CN/invader-affixes.json） =====

export interface InvaderWeaponAffix {
  /** 词条 ID（与「局内词条」一致） */
  id: string;
  name: string;
  /** 该词条在原版（75%）武器上的出现概率，单位 % */
  percent: number;
}

export interface InvaderWeaponAffixData {
  meta: { source: string; note: string };
  byCharacter: Record<string, { weapon: string; poolId: string; affixes: InvaderWeaponAffix[] }>;
}

export interface DropGroup {
  /** 球 ID（选项位抹掉后的整数，如 6000000） */
  id: string;
  /** 地形 / 敌人 / 备注，按表格原始顺序 */
  names: string[];
  /** 黑夜入侵者掉落：只在「深夜 · 入侵据点」出现，且固定 2 个选项（第 1 个是入侵者武器） */
  invader?: boolean;
  /** 普通掉落 */
  options: DropOption[];
  /** 深夜 · 普通据点的专用掉落。省略时沿用普通模式。 */
  deepNightOptions?: DropOption[];
  /** 深夜 · 变异（红皮怪）：选项数不变，池子升级 */
  mutationOptions?: DropOption[];
  /** 深夜 · 入侵（灾域）：要塞 / 教堂变成 3 选项，boss 只用这套池 */
  invasionOptions?: DropOption[];
}

/** 12 个基池（「基池对照表」抽屉用，口径见 docs/verify/掉落池池子口径.md） */
export interface DropBasePool {
  /** 与 meta.kinds 的 key 一致，可直接取标签文字与配色 */
  kind: DropKind;
  /** 池 ID；窄蓝角色池有 3000250 / 3000251 两个等价 ID */
  ids: string[];
  /** 条目数：按基础武器 ID 去重，并剔除权重 0 的空占位条目 */
  count: number;
  /** 一句话说明 */
  note: string;
}

export interface DropPoolsData {
  meta: {
    sourceNote: string;
    states: Record<'normal' | 'mutation' | 'invasion', string>;
    kinds: Record<DropKind, string>;
    basePools: DropBasePool[];
  };
  groups: DropGroup[];
}

export type ChestKind = 'iron' | 'wood' | 'wagon' | 'pickup' | 'other';

export interface ChestDropOutcome {
  itemId: number;
  name: string;
  weight: number;
  quantity: number;
  kind: 'item' | 'pool' | 'gold' | 'cursed' | 'empty';
  luck?: boolean;
  excludedTerrain?: TerrainKey;
}

export type EnemyDropOutcome = {
  weight: number;
  luck?: boolean;
} & (
  | { itemId?: never }
  | { itemId: number; name: string; rarity: 0 | 1 | 2 | 3 | 'red'; pool?: boolean; cursedPoolItemId?: number }
);

export interface EnemyEquipmentRoll {
  /** 连续奖池 ID。多个 ID 表示每个 ID 都按这组权重单独抽一次。 */
  lotIds: number[];
  outcomes: EnemyDropOutcome[];
}

export interface EnemyDropPoolsData {
  meta: { sourceNote: string; cursedPoolId: number };
  maps: Record<string, { label: string; terrain?: TerrainKey }>;
  mutationRolls: Partial<Record<number, { poolId: number; weight: number; luck?: boolean }[]>>;
  entries: ({
    id: number;
    enemy: string;
    aliases?: string[];
    sources: { lotId: number; placements: { npcId: number; mapIds: string[] }[] }[];
  } & (
    | { outcomes: EnemyDropOutcome[]; mutationLotId: number; rolls?: never; mutatedRolls?: never }
    | { rolls: EnemyEquipmentRoll[]; mutatedRolls: EnemyEquipmentRoll[]; outcomes?: never; mutationLotId?: never }
  ))[];
}

export interface SpecialDropRoll {
  id: number;
  label: string;
  outcomes: {
    itemId: number;
    name: string;
    weight: number;
    color?: string;
    luck?: boolean;
  }[];
}

interface ChestDropSource {
  label: string;
  map: string;
  rollIds: number[];
  deepNightRollIds?: number[];
}

export interface ChestDropVariant extends ChestDropSource {
  terrain?: TerrainKey;
  lotParam?: 'ItemLotParam_enemy';
  layout?: string;
  count?: number;
  equivalentSources?: ChestDropSource[];
}

export interface ChestDropEntry {
  id: string;
  name: string;
  kind: ChestKind;
  count?: number;
  summary: {
    label: string;
    /** 物品或池 ID，也可按同名奖池合并不同变体。 */
    outcome: number | string;
    highLow?: boolean;
    variantsWithRewardOnly?: boolean;
  }[];
  note?: string;
  variants: ChestDropVariant[];
}

export interface ChestDropPoolsData {
  entries: ChestDropEntry[];
  rolls: Record<string, ChestDropOutcome[]>;
  /** ItemTableParam 中已核对的子池物品权重及该池总权重。 */
  itemPools: Partial<
    Record<number, { totalWeight: number; itemWeights: Record<string, number>; cursedWeight?: number }>
  >;
}

// ===== 潜在能力池（src/data/zh-CN/potential_pools.json） =====

export interface PotentialPoolEntry {
  /** 解包物品 ID（强化版为同名高级版 ID） */
  id: number;
  /** 对应的 43 条词条 ID */
  entryId: string;
  name: string;
  desc: string;
  /** 是否为同名高级版（稀有度 2） */
  upgraded: boolean;
}

export interface PotentialPool {
  /** normal / purple / night1 / night1b / night2 */
  key: string;
  name: string;
  tableId: number;
  note: string;
  entries: PotentialPoolEntry[];
}

/** 掉落 ID（= ItemLotParam_enemy ID）下的一个槽位 */
export interface LotSlot {
  percent: number;
  kind: 'buff' | 'wending' | 'other';
  tableId?: number;
  /** buff 槽所属池：normal / purple / night1 / night1b / night2 */
  pool?: string;
  itemId?: number;
}

export interface PotentialPoolsData {
  meta: {
    sourceNote: string;
    upgradedLabel: string;
    wendingNote: string;
  };
  pools: PotentialPool[];
  /** 掉落 ID → 槽位（用于给 buff 槽上色、识别徘徊赐福） */
  lotSlots: Record<string, LotSlot[]>;
  /** 词条 ID → 出现的池 */
  entryPools: Record<string, string[]>;
}

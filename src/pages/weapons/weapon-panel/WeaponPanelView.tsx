import { lazy, Suspense, useMemo, useState } from 'react';
import { Button, Collapse, Empty, Select, Spin, Table, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { ExperimentOutlined } from '@ant-design/icons';
import { STATUS_LABELS } from '@/assets/icons/status';
import { weaponImageOf } from '@/assets/icons/weapons';
import AttackBonusButton from '@/components/common/AttackBonusButton';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import CharacterStatLabel from '@/components/common/CharacterStatLabel';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import GameIcon from '@/components/common/GameIcon';
import SkillLabel from '@/components/common/SkillLabel';
import PageShell from '@/components/common/PageShell';
import Panel from '@/components/common/Panel';
import ScalingCurveButton from '@/components/common/ScalingCurveButton';
import StatusIcon from '@/components/common/StatusIcon';
import { useNightfarerLevels } from '@/features/nightfarers/useNightfarerLevel15';
import { AFFINITY_LABELS } from '@/features/weapons/weaponAffinities';
import {
  calculateWeaponGuardBoost,
  weaponScalingGrade,
  WEAPON_REFERENCE_PANEL_RATE,
} from '@/features/weapons/weaponPanel';
import {
  getWeaponRelicConfig,
  getWeaponSources,
  WEAPON_RELIC_KIND_LABELS,
  WEAPON_RELIC_KINDS,
} from '@/features/weapons/weaponRelics';
import type { NightfarerName, StatusType, WeaponPanelCatalog, WeaponScalingDamageType, WeaponSource } from '@/types';
import DataManager from '@/utils/dataManager';
import {
  getCharacterPanels,
  renderComparisonName,
  type CharacterSettings,
  type ComparisonRow,
} from './weaponCharacters';
import WeaponCharacterDrawer from './WeaponCharacterDrawer';
import styles from './weaponPanelView.module.css';

const WeaponSkillPreview = lazy(() => import('./WeaponSkillPreview'));
const WeaponSpellPreview = lazy(() => import('./WeaponSpellPreview'));
const WeaponBlessingPreview = lazy(() => import('./WeaponBlessingPreview'));

type Weapon = WeaponPanelCatalog['weapons'][number];
type PanelResult = ComparisonRow['panel'];
type PanelPart = PanelResult['parts'][number];

const WEAPON_CATEGORIES: Readonly<Record<number, string>> = {
  1: '短剑',
  3: '直剑',
  5: '大剑',
  7: '特大剑',
  9: '曲剑',
  11: '大曲剑',
  13: '刀',
  14: '双头剑',
  15: '刺剑',
  16: '重刺剑',
  17: '斧',
  19: '大斧',
  21: '槌',
  23: '大槌',
  24: '连枷',
  25: '矛',
  28: '大矛',
  29: '戟',
  31: '镰刀',
  35: '拳头',
  37: '钩爪',
  39: '软鞭',
  41: '特大武器',
  51: '弓',
  53: '大弓',
  55: '弩',
  56: '弩炮',
  57: '法杖',
  61: '圣印记',
  65: '小盾',
  67: '中盾',
  69: '大盾',
  87: '火把',
};

const QUALITIES = [
  { label: '白色', short: '白', color: 'default', value: 0 },
  { label: '蓝色', short: '蓝', color: 'blue', value: 1 },
  { label: '紫色', short: '紫', color: 'purple', value: 2 },
  { label: '金色（传说武器）', short: '金', color: 'gold', value: 3 },
] as const;
const CURSED_QUALITY = { label: '红色（诅咒武器）', value: 4 };

const DAMAGE_ROWS = [
  { key: 'physical', label: '物理', icon: 'standard', attack: 'attackBasePhysics', guard: 'physGuardCutRate' },
  { key: 'magic', label: '魔力', icon: 'magic', attack: 'attackBaseMagic', guard: 'magGuardCutRate' },
  { key: 'fire', label: '火焰', icon: 'fire', attack: 'attackBaseFire', guard: 'fireGuardCutRate' },
  { key: 'lightning', label: '雷电', icon: 'lightning', attack: 'attackBaseThunder', guard: 'thunGuardCutRate' },
  { key: 'holy', label: '神圣', icon: 'holy', attack: 'attackBaseDark', guard: 'darkGuardCutRate' },
] as const;
const SCALING_FIELDS = [
  ['力气', 'correctStrength'],
  ['灵巧', 'correctAgility'],
  ['智力', 'correctMagic'],
  ['信仰', 'correctFaith'],
  ['感应', 'correctLuck'],
] as const;
const LEVEL_OPTIONS = Array.from({ length: 15 }, (_, index) => ({ label: `${index + 1} 级`, value: index + 1 }));
const CATEGORY_OPTIONS = Object.entries(WEAPON_CATEGORIES).map(([value, label]) => ({ label, value: Number(value) }));
const QUALITY_OPTIONS = [...QUALITIES, CURSED_QUALITY];
const numberFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const formatSpellValue = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 }).format;
const format = (value: number) => numberFormat.format(value);
const referencePart = (part: PanelPart) => part.total * WEAPON_REFERENCE_PANEL_RATE;

function panelPart(panel: PanelResult, type: WeaponScalingDamageType) {
  return panel.parts.find((part) => part.damageType === type);
}

function panelCurveUses({ parts, spellScaling, buildup }: PanelResult, arcane: number) {
  // 固定附加攻击力和零权重的能力点不参与补正。
  const attacks = parts.flatMap(({ damageType, curveId, scaling }) => {
    const stats = scaling.filter(({ weight }) => weight > 0);
    const label = DAMAGE_ROWS.find(({ key }) => key === damageType)?.label;
    return stats.length && label ? [{ label, curveId, stats }] : [];
  });
  return [
    ...attacks,
    ...(spellScaling ? [{ label: spellScaling.label, curveId: spellScaling.curveId, stats: [spellScaling] }] : []),
    ...buildup.map(({ status, curveId }) => ({
      label: `${STATUS_LABELS[status]}累积量表`,
      curveId,
      stats: [{ stat: '感应', points: arcane }],
    })),
  ];
}

function availableCurses(weapon: Weapon) {
  const sources = getWeaponSources(weapon.familyId);
  return !sources.length || sources.some((s) => s.value === 'invader') ? weapon.cursedInstances : [];
}

function qualityOptions(weapon: Weapon, cursedOnly: boolean) {
  const ordinary = cursedOnly
    ? []
    : weapon.levels.map((level) => {
        const { short, color } = QUALITIES[Math.min(weapon.rarity + level, 3)];
        return { value: `normal-${level}`, label: `${short} · +${level}`, level, color };
      });
  const cursed = [...new Set(availableCurses(weapon).map(({ level }) => level))].map((level) => ({
    value: `cursed-${level}`,
    label: `红 · 诅咒 +${level}`,
    level,
    color: 'red',
  }));
  return [...ordinary, ...cursed];
}

type DamageRow = (typeof DAMAGE_ROWS)[number] & {
  raw: number;
  guardRate: number;
  part?: PanelPart;
};

function relicAdjustment({ relicRate, relicOffset, base }: PanelPart) {
  if (relicOffset) return `${relicOffset > 0 ? '+' : '−'}${Math.abs(relicOffset)}`;
  if (relicRate !== 1 && base) return `× ${format(relicRate * 100)}%`;
  return '';
}

function referenceFormula(part: PanelPart) {
  const sum = `${format(part.base)} + ${format(part.bonus)}`;
  const adjustment = relicAdjustment(part);
  const expression = part.relicOffset ? `（${sum} ${adjustment}）` : `（${sum}）${adjustment}`;
  const adjusted = part.clamped ? `max（0，${expression}）` : expression;
  return `参考分项${adjusted} × ${WEAPON_REFERENCE_PANEL_RATE} = ${format(referencePart(part))}`;
}

const damageColumns = (withAddition: boolean): TableColumnsType<DamageRow> => [
  {
    title: '属性',
    key: 'damage',
    width: 100,
    render: (_, row) => (
      <span className={styles.damageLabel}>
        <DamageTypeIcon type={row.icon} size={16} />
        {row.label}
      </span>
    ),
  },
  { title: '基础攻击力', dataIndex: 'raw', width: 104, align: 'right' },
  {
    title: '强化后基值',
    key: 'reinforced',
    width: 104,
    align: 'right',
    render: (_, { part }) => (part ? format(part.base) : '—'),
  },
  {
    title: '能力补正加成',
    key: 'bonus',
    width: 116,
    align: 'right',
    render: (_, { part }) => (part ? format(part.bonus) : '—'),
  },
  {
    title: '遗物调整',
    key: 'relic',
    width: 96,
    align: 'right',
    hidden: !withAddition,
    render: (_, { part }) => (part && relicAdjustment(part)) || '—',
  },
  {
    title: '参考分项',
    key: 'reference',
    width: 96,
    align: 'right',
    render: (_, { part }) => (part ? <strong>{format(referencePart(part))}</strong> : '—'),
  },
  {
    title: '基础防御减伤率',
    dataIndex: 'guardRate',
    width: 132,
    align: 'right',
    render: (value: number) => `${format(value)}%`,
  },
];

const comparisonValue = (row: ComparisonRow, type: WeaponScalingDamageType) => {
  const part = panelPart(row.panel, type);
  return part ? referencePart(part) : 0;
};
const comparisonDamageColumns: TableColumnsType<ComparisonRow> = DAMAGE_ROWS.map(({ key, label, icon }) => ({
  title: (
    <span className={styles.damageLabel}>
      <DamageTypeIcon type={icon} size={16} />
      {label}
    </span>
  ),
  key,
  width: 93,
  align: 'right',
  sorter: (a, b) => comparisonValue(a, key) - comparisonValue(b, key),
  render: (_, row) => format(comparisonValue(row, key)),
}));

function buildupLabel(status: StatusType) {
  return (
    <span className={styles.damageLabel}>
      <StatusIcon status={status} size={16} />
      {STATUS_LABELS[status]}累积量表
    </span>
  );
}

function comparisonColumns(panel?: PanelResult): TableColumnsType<ComparisonRow> {
  const columns: TableColumnsType<ComparisonRow> = [
    {
      title: '渡夜者',
      key: 'name',
      width: 164,
      render: renderComparisonName,
    },
  ];
  if (panel?.spellScaling) {
    const value = (row: ComparisonRow) => row.panel.spellScaling?.total ?? 0;
    columns.push({
      title: panel.spellScaling.label,
      key: 'spellScaling',
      width: 112,
      align: 'right',
      sorter: (a, b) => value(a) - value(b),
      defaultSortOrder: 'descend',
      render: (_, row) => <strong>{value(row)}</strong>,
    });
  }
  panel?.buildup.forEach(({ status }, index) => {
    const value = (row: ComparisonRow) => row.panel.buildup[index].total;
    columns.push({
      title: buildupLabel(status),
      key: status,
      width: 160,
      align: 'right',
      sorter: (a, b) => value(a) - value(b),
      render: (_, row) => format(value(row)),
    });
  });
  columns.push(...comparisonDamageColumns, {
    title: panel?.spellScaling ? '近战合计' : '参考合计',
    key: 'total',
    width: 112,
    align: 'right',
    sorter: (a, b) => a.panel.referenceTotal - b.panel.referenceTotal,
    defaultSortOrder: panel?.spellScaling ? undefined : 'descend',
    render: (_, { panel }) => <strong>{format(panel.referenceTotal)}</strong>,
  });
  return columns;
}

interface WeaponPanelProps {
  compareLegendary: boolean;
  initialFamilyId?: number;
}

function WeaponCatalog({ data, compareLegendary, initialFamilyId }: WeaponPanelProps & { data: WeaponPanelCatalog }) {
  const nightfarers = useNightfarerLevels();
  const [category, setCategory] = useState<number>();
  const [rarity, setRarity] = useState<number | undefined>(compareLegendary ? 3 : undefined);
  const [selectedFamily, setSelectedFamily] = useState(initialFamilyId);
  const [selection, setSelection] = useState<{
    family: number;
    variant: number;
    quality: string;
    source?: WeaponSource;
  }>();
  const [selectedCharacter, setSelectedCharacter] = useState<NightfarerName>('追踪者');
  const [level, setLevel] = useState(15);
  const [compare, setCompare] = useState(compareLegendary);
  const [settings, setSettings] = useState<CharacterSettings>({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [relicSelection, setRelicSelection] = useState<{ family: number; entryId: string }>();
  const [additionSelection, setAdditionSelection] = useState<{ family: number; entryId: string }>();
  const families = useMemo(() => {
    const ids = Object.keys(data.families).map(Number);
    const nameCounts = new Map<string, number>();
    for (const id of ids) {
      const { name } = data.weapons[id];
      nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
    }
    return ids.map((id) => {
      const { name } = data.weapons[id];
      return {
        value: id,
        image: weaponImageOf(data.weapons[id].iconId),
        label: nameCounts.get(name) === 1 ? name : `${name}（${id}）`,
        hasCurse: data.families[id].some((variant) => availableCurses(data.weapons[variant]).length > 0),
      };
    });
  }, [data]);
  const cursedOnly = rarity === CURSED_QUALITY.value;
  const familyOptions = families.filter(({ value, hasCurse }) => {
    const weapon = data.weapons[value];
    const matchesQuality = rarity === undefined || (cursedOnly ? hasCurse : weapon.rarity === rarity);
    return (category === undefined || weapon.wepType === category) && matchesQuality;
  });

  const selected = familyOptions.find(({ value }) => value === selectedFamily) ?? familyOptions[0];
  const family = selected?.value;
  const image = selected?.image;
  const variants =
    family === undefined
      ? []
      : data.families[family].filter((id) => !cursedOnly || availableCurses(data.weapons[id]).length);
  const currentSelection = selection?.family === family ? selection : undefined;
  const variant = variants.find((id) => id === currentSelection?.variant) ?? variants[0];
  const weapon = data.weapons[variant];
  const sources = weapon ? getWeaponSources(weapon.familyId) : [];
  const qualities = weapon
    ? qualityOptions(weapon, cursedOnly).filter(
        (option) => !sources.length || sources.some((s) => s.minLevel <= option.level),
      )
    : [];
  const quality = qualities.find(({ value }) => value === currentSelection?.quality) ?? qualities[0];
  // 红武只来自掉落。切回低于掉落等级的品质时，恢复出击装备。
  const sourceFor = (option: typeof quality, preferred?: WeaponSource) => {
    if (option.color === 'red') return sources.find((s) => s.value === 'invader');
    return sources.find((s) => s.value === preferred && s.minLevel <= option.level) ?? sources[0];
  };
  const source = quality && sourceFor(quality, currentSelection?.source);
  const guardBoost = quality && calculateWeaponGuardBoost(data, variant, quality.level);
  const relicConfig = family === undefined ? undefined : getWeaponRelicConfig(family, source?.value);
  const addition = relicConfig?.additions.find(
    ({ value }) => value === additionSelection?.entryId && additionSelection.family === family,
  );
  const characters =
    nightfarers && quality
      ? getCharacterPanels(data, variant, quality.level, nightfarers.levels, level, settings, addition)
      : [];
  const current = characters.find(({ name }) => name === selectedCharacter) ?? characters[0];
  const character = current?.name ?? selectedCharacter;
  const stats = current?.stats;
  const panel = current?.panel;
  const spell = panel?.spellScaling;
  const meters = panel?.buildup ?? [];
  const physical = panel && panelPart(panel, 'physical');
  const addedElement = panel?.parts.find(({ relicOffset }) => relicOffset > 0);
  const conversionCount = characters.filter(({ converted }) => converted).length;
  const selectedRelic = relicConfig?.options.find(
    ({ entryId, enabled }) => enabled && entryId === relicSelection?.entryId && relicSelection?.family === family,
  );
  const relicGroups = relicConfig
    ? WEAPON_RELIC_KINDS.map((kind) => ({
        label: WEAPON_RELIC_KIND_LABELS[kind],
        options: relicConfig.options
          .filter((option) => option.kind === kind)
          .map((option) => ({
            value: option.entryId,
            title: option.label,
            label: (
              <SkillLabel paramId={option.targetId} size={20}>
                {option.label}
              </SkillLabel>
            ),
            disabled: !option.enabled,
          })),
      }))
    : [];

  const blessingHref =
    weapon?.rarity === 3
      ? `?${new URLSearchParams({ page: 'skills-and-spells', section: 'weapon-blessing-effects', blessing: weapon.name })}`
      : undefined;

  return (
    <PageShell className={styles.page}>
      <Panel id="weapon-catalog" className={styles.catalog}>
        <div className={styles.sectionHeading}>
          <div className={styles.catalogTitle}>
            <h2>武器图鉴</h2>
            <span>
              {familyOptions.length} / {data.meta.familyCount} 把武器
            </span>
          </div>
          <div className={styles.catalogActions}>
            {weapon && panel && stats && (
              <ScalingCurveButton
                current={{
                  title: `${weapon.name} · ${character} ${level} 级`,
                  uses: panelCurveUses(panel, stats.感应),
                }}
              />
            )}
            <AttackBonusButton />
          </div>
        </div>
        <div className={weapon && quality ? styles.catalogBody : undefined}>
          {weapon && quality && (
            <>
              <div className={styles.artwork} data-quality={quality.color}>
                {image ? (
                  <GameIcon className={styles.portrait} src={image} size={144} alt={weapon.name} loading="lazy" />
                ) : (
                  <span>{WEAPON_CATEGORIES[weapon.wepType]}</span>
                )}
              </div>
              <div className={styles.identity}>
                <h2>{weapon.name}</h2>
                <div className={styles.category}>
                  {image && WEAPON_CATEGORIES[weapon.wepType]}
                  <Tag color={quality.color} className={styles.qualityTag}>
                    {quality.label}
                  </Tag>
                  {source && <Tag>{source.label}</Tag>}
                  {blessingHref && (
                    <Button href={blessingHref} type="link" size="small">
                      查看庇佑
                    </Button>
                  )}
                </div>
              </div>
              <div className={styles.totals} aria-live="polite">
                {spell && (
                  <div className={styles.total}>
                    <span>{spell.label}</span>
                    <strong>{spell.total}</strong>
                  </div>
                )}
                <div className={styles.total}>
                  <span>{spell ? '近战参考面板' : '参考面板'}</span>
                  {panel ? (
                    <strong>{format(panel.referenceTotal)}</strong>
                  ) : nightfarers ? (
                    <strong>—</strong>
                  ) : (
                    <Spin size="small" />
                  )}
                </div>
              </div>
            </>
          )}
          <div className={styles.catalogFilters}>
            <div className={styles.field}>
              <label htmlFor="weapon-category">武器类别</label>
              <Select
                id="weapon-category"
                allowClear
                placeholder="所有类别"
                value={category}
                options={CATEGORY_OPTIONS}
                onChange={setCategory}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="weapon-base-rarity">品质筛选</label>
              <Select
                id="weapon-base-rarity"
                allowClear
                placeholder="所有品质"
                value={rarity}
                options={QUALITY_OPTIONS}
                onChange={setRarity}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="weapon-choice">武器</label>
              <Select
                id="weapon-choice"
                showSearch={{ optionFilterProp: 'label' }}
                placeholder="搜索武器名称"
                value={family}
                options={familyOptions}
                optionRender={({ data: option }) => (
                  <span className={styles.weaponOption}>
                    <GameIcon src={option.image} size={22} loading="lazy" />
                    {option.label}
                  </span>
                )}
                onChange={(id) => {
                  setSelectedFamily(id);
                  setSelection(undefined);
                }}
                notFoundContent="没有匹配的武器"
              />
            </div>
          </div>
        </div>
      </Panel>

      {weapon && family !== undefined && quality ? (
        <>
          <Panel className={styles.detail}>
            <div className={styles.configuration}>
              <div className={styles.field}>
                <label htmlFor="weapon-quality">当前品质</label>
                <Select
                  id="weapon-quality"
                  options={qualities}
                  value={quality.value}
                  disabled={qualities.length === 1}
                  onChange={(value, option) => {
                    if (!option || Array.isArray(option)) return;
                    setSelection({ family, variant, quality: value, source: sourceFor(option, source?.value)?.value });
                  }}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="weapon-affinity">质变</label>
                <Select
                  id="weapon-affinity"
                  value={variant}
                  disabled={variants.length <= 1}
                  options={variants.map((value) => ({ value, label: AFFINITY_LABELS[data.weapons[value].affinity] }))}
                  onChange={(value) => setSelection({ family, variant: value, quality: quality.value })}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="weapon-nightfarer">渡夜者{current?.converted && '（已转职）'}</label>
                <Select
                  id="weapon-nightfarer"
                  value={character}
                  options={characters.map(({ name }) => ({ label: name, value: name }))}
                  optionRender={({ data: option }) => <CharacterAvatar name={option.value} />}
                  onChange={setSelectedCharacter}
                  loading={!nightfarers}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="weapon-character-level">等级</label>
                <Select id="weapon-character-level" options={LEVEL_OPTIONS} value={level} onChange={setLevel} />
              </div>
              <Button icon={<ExperimentOutlined />} disabled={!current} onClick={() => setSettingsOpen(true)}>
                泪滴转职{conversionCount > 0 && `（${conversionCount}）`}
              </Button>
            </div>
            {source && (sources.length > 1 || relicConfig) && (
              <div className={styles.relicField}>
                <div className={styles.sourceFields}>
                  {sources.length > 1 && (
                    <div className={styles.field}>
                      <label htmlFor="weapon-source">武器来源</label>
                      <Select
                        id="weapon-source"
                        value={source.value}
                        options={sources}
                        disabled={cursedOnly}
                        onChange={(value) => {
                          const next = sources.find((s) => s.value === value);
                          if (!next) return;
                          const nextQuality = qualities.find(
                            (q) => q.color !== 'red' && q.level >= Math.max(quality.level, next.minLevel),
                          );
                          if (nextQuality) setSelection({ family, variant, quality: nextQuality.value, source: value });
                        }}
                      />
                    </div>
                  )}
                  {relicConfig && (
                    <div className={`${styles.field} ${styles.relicChoice}`}>
                      <label htmlFor="weapon-relic">出击遗物 · 改写{WEAPON_RELIC_KIND_LABELS[relicConfig.kind]}</label>
                      <Select
                        id="weapon-relic"
                        allowClear
                        showSearch={{ optionFilterProp: 'title' }}
                        placeholder={`选择可改写${WEAPON_RELIC_KIND_LABELS[relicConfig.kind]}的遗物词条`}
                        value={selectedRelic?.entryId}
                        options={relicGroups}
                        onChange={(entryId) => {
                          if (!entryId || family === undefined) {
                            setRelicSelection(undefined);
                            return;
                          }
                          setRelicSelection({ family, entryId });
                        }}
                      />
                    </div>
                  )}
                  {relicConfig && relicConfig.additions.length > 0 && (
                    <div className={`${styles.field} ${styles.relicChoice}`}>
                      <label htmlFor="weapon-relic-addition">出击遗物 · 附加属性或异常</label>
                      <Select
                        id="weapon-relic-addition"
                        allowClear
                        showSearch={{ optionFilterProp: 'label' }}
                        placeholder="选择一条附加属性或异常的遗物词条"
                        value={addition?.value}
                        options={[...relicConfig.additions]}
                        onChange={(entryId) => setAdditionSelection(entryId ? { family, entryId } : undefined)}
                      />
                    </div>
                  )}
                </div>
                <p className={styles.notes}>
                  {relicConfig && (
                    <>
                      {relicConfig.kind === 'skill'
                        ? '改写战技与附加效果可各选一条，强化后保留。'
                        : '遗物只改写第一栏，强化后保留出击时的两栏法术。'}
                      灰色词条对这把武器无效。
                    </>
                  )}
                  {source.value === 'invader' && (
                    <>
                      灾域据点的黑夜入侵者掉落潜在能力球，第一项为对应武器 +2，可能是红色诅咒版。出击遗物不生效。
                      {quality.level === 3 && '当前为普通掉落版强化至 +3。'}
                    </>
                  )}
                  {source.value === 'omen' &&
                    '击败「征兆」后获得的金色 +3 武器固定使用「风暴管束者」，不受出击遗物影响。'}
                </p>
                {addition && 'status' in addition && (
                  <p className={styles.notes}>
                    武器攻击力降低 15%，基础{STATUS_LABELS[addition.status]}量表 +{addition.base}
                    ，按当前感应计算累积量。
                  </p>
                )}
                {physical && addedElement && (
                  <p className={styles.notes}>
                    参考面板的物理分项
                    {physical.clamped
                      ? '暂按最低 0 试算'
                      : ` −${format(-physical.relicOffset * WEAPON_REFERENCE_PANEL_RATE)}`}
                    ，{DAMAGE_ROWS.find(({ key }) => key === addedElement.damageType)?.label}分项 +
                    {format(addedElement.relicOffset * WEAPON_REFERENCE_PANEL_RATE)}。
                    {physical.clamped && '物理分项不足扣减，实际下限待实测。'}
                  </p>
                )}
              </div>
            )}
            <WeaponCharacterDrawer
              open={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              level={level}
              current={character}
              characters={characters}
              settings={settings}
              onChange={setSettings}
            />

            {spell && (
              <div className={styles.notes}>
                <p>
                  {spell.label}按{spell.stat} {spell.points} 点计算（{spell.curveId} 号曲线），基础 100 ×{' '}
                  {spell.influenceRate}% × 触媒倍率 {spell.rate} ×（1 + {format(spell.multiplier * 100)}%） ≈{' '}
                  {formatSpellValue(spell.raw)}，向下取整为 <strong>{spell.total}</strong>。
                </p>
              </div>
            )}
            <div className={styles.sectionHeading}>
              <h3>攻击与防御</h3>
              <span>
                防御强度 <strong>{format(guardBoost.total)}</strong>
                {guardBoost.rate !== 1 && `（基础 ${format(guardBoost.base)} × ${guardBoost.rate}）`}
              </span>
            </div>
            <Table
              key={`${variant}-${addition?.value ?? ''}`}
              rowKey="key"
              size="small"
              columns={damageColumns(!!addition)}
              dataSource={DAMAGE_ROWS.map((damage) => ({
                ...damage,
                raw: weapon[damage.attack],
                guardRate: weapon[damage.guard],
                part: panel && panelPart(panel, damage.key),
              }))}
              pagination={false}
              expandable={{
                columnWidth: 32,
                rowExpandable: ({ part }) => !!(part?.base || part?.relicOffset),
                expandedRowRender: ({ part }) =>
                  part && (
                    <div className={styles.notes}>
                      {part.base > 0 && (
                        <p>
                          {part.curveId} 号曲线 · 强化后基值 {format(part.base)}
                        </p>
                      )}
                      {part.scaling
                        .filter(({ weight }) => weight > 0)
                        .map(({ stat, points, weight, growth, multiplier }) => (
                          <p key={stat}>
                            {stat} {points} 点　{format(part.base)} × 补正权重 {format(weight)}% × 成长值{' '}
                            {format(growth)}% = {format(part.base * multiplier)}
                          </p>
                        ))}
                      <p>{referenceFormula(part)}</p>
                    </div>
                  ),
              }}
              scroll={{ x: addition ? 780 : 684 }}
            />
            <div className={styles.sectionHeading}>
              <h3>基础补正</h3>
              <span>补正等级与权重</span>
            </div>
            <dl className={styles.scaling}>
              {SCALING_FIELDS.map(([stat, field]) => (
                <div key={stat}>
                  <dt>
                    <CharacterStatLabel stat={stat} />
                  </dt>
                  <dd title={weapon[field] === 0 ? '无补正，权重 0' : undefined}>
                    <span className={styles.grade}>{weaponScalingGrade(data.scalingGrades, weapon[field])}</span>
                    {weapon[field] > 0 && format(weapon[field])}
                  </dd>
                  {stats && <dd className={styles.points}>角色 {stats[stat]} 点</dd>}
                </div>
              ))}
            </dl>
            {meters.length > 0 && (
              <>
                <div className={styles.sectionHeading}>
                  <h3>{addition && 'status' in addition ? '武器异常量表（含遗物附加）' : '武器自带异常量表'}</h3>
                  <span>感应 {stats?.感应} 点 · 按 100% 量表倍率试算</span>
                </div>
                <dl className={styles.meters}>
                  {meters.map(({ status, curveId, base, relicBase, growth, total }) => (
                    <div key={status}>
                      <dt>{buildupLabel(status)}</dt>
                      <dd>
                        <strong>{format(total)}</strong>
                      </dd>
                      <dd className={styles.points}>
                        {relicBase
                          ? base
                            ? `（自带 ${base} + 遗物 ${relicBase}）`
                            : `遗物 ${relicBase}`
                          : `基础 ${base}`}{' '}
                        ×（1 + {format(growth)}%） · {curveId} 号曲线
                      </dd>
                    </div>
                  ))}
                </dl>
                {spell && <div className={styles.notes}>仅计触媒自身攻击，施法时另计。</div>}
              </>
            )}
          </Panel>
          {blessingHref && panel && (
            <Collapse
              items={[
                {
                  key: 'blessing',
                  label: '传说武器庇佑',
                  children: (
                    <Suspense fallback={<Spin size="small" />}>
                      <WeaponBlessingPreview
                        key={weapon.familyId}
                        weaponId={weapon.familyId}
                        rawTotal={panel.rawTotal}
                      />
                    </Suspense>
                  ),
                },
              ]}
            />
          )}
          {panel && stats && (
            <div id="weapon-skill-preview">
              <Collapse
                items={[
                  {
                    key: 'skill',
                    label: `${spell?.school ?? '战技'}与攻击力试算`,
                    children: (
                      <Suspense fallback={<Spin size="small" />}>
                        {spell ? (
                          <WeaponSpellPreview
                            key={`${variant}-${source?.value}`}
                            source={source?.value}
                            weaponId={variant}
                            level={quality.level}
                            cursed={quality.color === 'red'}
                            current={current}
                            characters={characters}
                            relic={selectedRelic?.kind !== 'skill' ? selectedRelic : undefined}
                          />
                        ) : (
                          <WeaponSkillPreview
                            key={source && `${variant}-${source.value}`}
                            source={source?.value}
                            parameters={data}
                            weaponId={variant}
                            familyId={weapon.familyId}
                            level={quality.level}
                            cursed={quality.color === 'red'}
                            current={current}
                            characters={characters}
                            relic={selectedRelic?.kind === 'skill' ? selectedRelic : undefined}
                          />
                        )}
                      </Suspense>
                    ),
                  },
                ]}
              />
            </div>
          )}
          <div id="weapon-strength-panel">
            <Collapse
              activeKey={compare ? ['compare'] : []}
              onChange={(keys) => setCompare(keys.includes('compare'))}
              items={[
                {
                  key: 'compare',
                  label: '对比全部渡夜者',
                  children: (
                    <Table
                      key={[spell?.label, ...meters.map(({ status }) => status)].join('-')}
                      rowKey="name"
                      size="small"
                      columns={comparisonColumns(panel)}
                      showSorterTooltip={false}
                      dataSource={characters}
                      loading={!nightfarers}
                      locale={{ emptyText: '没有可用的角色数据' }}
                      rowClassName={(row) => (row.name === character ? styles.selectedCharacter : '')}
                      pagination={false}
                      scroll={{ x: 741 + (spell ? 112 : 0) + meters.length * 160 }}
                    />
                  ),
                },
              ]}
            />
          </div>
        </>
      ) : (
        <Empty description="没有符合筛选条件的武器" />
      )}

      <div className={styles.notes}>
        <p>
          参考面板将强化后的各项基础攻击力与能力补正加成相加，计入所选出击遗物的调整，乘 {WEAPON_REFERENCE_PANEL_RATE}{' '}
          后对合计向下取整。分项保留两位小数。
        </p>
        <p>小盾、中盾、大盾和火把的防御强度随强化提升。此处按装备自身的强化倍率计算，未计持握、附魔和角色效果。</p>
        <p>
          试算使用当前等级和转职配置的能力点。动作倍率、庇佑、外部增益与目标减伤另行结算。红色品质使用该诅咒实例的基础强化等级，词条效果另计。
        </p>
        <p>
          数据来源为 Reg. {data.meta.regulation} 的 {data.meta.source}
        </p>
      </div>
    </PageShell>
  );
}

export default function WeaponPanelView(props: WeaponPanelProps) {
  const data = DataManager.getInstance().getWeaponPanel();
  if (!data)
    return (
      <PageShell>
        <Empty description="武器参数加载失败，请刷新页面重试" />
      </PageShell>
    );
  return <WeaponCatalog data={data} {...props} />;
}

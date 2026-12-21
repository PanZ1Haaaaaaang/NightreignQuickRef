import { lazy, Suspense, useMemo, useState } from 'react';
import { Button, Collapse, Empty, Grid, Select, Spin, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { ExperimentOutlined, RightOutlined } from '@ant-design/icons';
import { DAMAGE_LABELS } from '@/assets/icons/damage';
import { STATUS_LABELS } from '@/assets/icons/status';
import AttackBonusButton from '@/components/common/AttackBonusButton';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import CharacterStatLabel from '@/components/common/CharacterStatLabel';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import SkillLabel from '@/components/common/SkillLabel';
import PageShell from '@/components/common/PageShell';
import Panel from '@/components/common/Panel';
import ScalingCurveButton from '@/components/common/ScalingCurveButton';
import StatusIcon from '@/components/common/StatusIcon';
import { useNightfarerLevels } from '@/features/nightfarers/useNightfarerLevel15';
import { AFFINITY_LABELS } from '@/features/weapons/weaponAffinities';
import {
  enchantedReference,
  enchantmentBonus,
  flatEnchantmentBonus,
  weaponEnchantments,
} from '@/features/weapons/weaponAttributes';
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
import type {
  NightfarerName,
  StatusType,
  WeaponEnchantment,
  WeaponPanelCatalog,
  WeaponScalingDamageType,
  WeaponSource,
} from '@/types';
import DataManager from '@/utils/dataManager';
import {
  getCharacterPanels,
  renderComparisonName,
  type CharacterSettings,
  type ComparisonRow,
} from './weaponCharacters';
import WeaponCharacterDrawer from './WeaponCharacterDrawer';
import { availableCurses, catalogFamilies, QUALITIES } from './weaponCatalog';
import WeaponPicker from './WeaponPicker';
import WeaponSummary from './WeaponSummary';
import styles from './weaponPanelView.module.css';

const WeaponSkillPreview = lazy(() => import('./WeaponSkillPreview'));
const WeaponSpellPreview = lazy(() => import('./WeaponSpellPreview'));
const WeaponBlessingPreview = lazy(() => import('./WeaponBlessingPreview'));

type Weapon = WeaponPanelCatalog['weapons'][number];
type PanelResult = ComparisonRow['panel'];
type PanelPart = PanelResult['parts'][number];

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

function qualityOptions(weapon: Weapon) {
  const ordinary = weapon.levels.map((level) => {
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
  enchantment: number;
};

function relicAdjustment({ relicRate, relicOffset, base }: PanelPart) {
  if (relicOffset) return `${relicOffset > 0 ? '+' : '−'}${Math.abs(relicOffset)}`;
  if (relicRate !== 1 && base) return `× ${format(relicRate * 100)}%`;
  return '';
}

function referenceFormula(part: PanelPart, enchantment: number) {
  const sum = `${format(part.base)} + ${format(part.bonus)}`;
  const adjustment = relicAdjustment(part);
  const expression = part.relicOffset ? `（${sum} ${adjustment}）` : `（${sum}）${adjustment}`;
  const adjusted = part.clamped ? `max（0，${expression}）` : expression;
  const extra = enchantment ? ` + ${format(enchantment)}（附魔）` : '';
  return `参考分项${adjusted} × ${WEAPON_REFERENCE_PANEL_RATE}${extra} = ${format(referencePart(part) + enchantment)}`;
}

const damageColumns = (
  withAddition: boolean,
  withEnchantment: boolean,
  compact: boolean,
): TableColumnsType<DamageRow> => [
  {
    title: '属性',
    key: 'damage',
    width: compact ? 68 : 100,
    render: (_, row) => (
      <span className={styles.damageLabel}>
        <DamageTypeIcon type={row.icon} size={16} />
        {row.label}
      </span>
    ),
  },
  { title: '基础攻击力', dataIndex: 'raw', width: 104, align: 'right', hidden: compact },
  {
    title: '强化后基值',
    hidden: compact,
    key: 'reinforced',
    width: 104,
    align: 'right',
    render: (_, { part }) => (part ? format(part.base) : '—'),
  },
  {
    title: '能力补正加成',
    hidden: compact,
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
    hidden: !withAddition || compact,
    render: (_, { part }) => (part && relicAdjustment(part)) || '—',
  },
  {
    title: '武器',
    key: 'weapon',
    hidden: !compact || !withEnchantment,
    align: 'right',
    render: (_, { part }) => (part ? format(referencePart(part)) : '—'),
  },
  {
    title: compact ? '附魔' : '附魔加成',
    key: 'enchantment',
    hidden: !withEnchantment,
    width: compact ? 48 : 96,
    align: 'right',
    render: (_, { enchantment }) =>
      enchantment ? <strong className={styles.extraValue}>+{format(enchantment)}</strong> : '—',
  },
  {
    title: compact && withEnchantment ? '合计' : '参考分项',
    key: 'reference',
    width: compact ? undefined : 96,
    align: 'right',
    render: (_, { part, enchantment }) => (part ? <strong>{format(referencePart(part) + enchantment)}</strong> : '—'),
  },
  {
    title: compact ? '减伤率' : '基础防御减伤率',
    dataIndex: 'guardRate',
    width: compact ? 66 : 132,
    align: 'right',
    render: (value: number) => `${format(value)}%`,
  },
];

const comparisonValue = (row: ComparisonRow, type: WeaponScalingDamageType, effect?: WeaponEnchantment) => {
  const part = panelPart(row.panel, type);
  return part ? referencePart(part) + enchantmentBonus(part, effect) : 0;
};
const comparisonDamageColumns = (enchantment?: WeaponEnchantment): TableColumnsType<ComparisonRow> =>
  DAMAGE_ROWS.map(({ key, label, icon }) => ({
    title: (
      <span className={styles.damageLabel}>
        <DamageTypeIcon type={icon} size={16} />
        {label}
      </span>
    ),
    key,
    width: 93,
    align: 'right',
    sorter: (a, b) => comparisonValue(a, key, enchantment) - comparisonValue(b, key, enchantment),
    render: (_, row) => format(comparisonValue(row, key, enchantment)),
  }));

function buildupLabel(status: StatusType) {
  return (
    <span className={styles.damageLabel}>
      <StatusIcon status={status} size={16} />
      {STATUS_LABELS[status]}累积量表
    </span>
  );
}

function comparisonColumns(panel?: PanelResult, enchantment?: WeaponEnchantment): TableColumnsType<ComparisonRow> {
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
  const hit = enchantment?.buildup;
  if (hit) {
    columns.push({
      title: (
        <span className={styles.damageLabel}>
          <StatusIcon status={hit.status} size={16} />
          附魔 · {STATUS_LABELS[hit.status]}量表
        </span>
      ),
      key: 'enchantmentBuildup',
      width: 160,
      align: 'right',
      render: () => `+${hit.amount}`,
    });
  }
  columns.push(...comparisonDamageColumns(enchantment), {
    title: panel?.spellScaling ? '近战合计' : '参考合计',
    key: 'total',
    width: 112,
    align: 'right',
    sorter: (a, b) => enchantedReference(a.panel, enchantment) - enchantedReference(b.panel, enchantment),
    defaultSortOrder: panel?.spellScaling ? undefined : 'descend',
    render: (_, { panel }) => (
      <strong>
        {format(enchantedReference(panel, enchantment))}
        {enchantment?.flat && ` + ${Math.floor(flatEnchantmentBonus(enchantment))}`}
      </strong>
    ),
  });
  return columns;
}

interface WeaponPanelProps {
  compareLegendary: boolean;
  initialFamilyId?: number;
}

function WeaponCatalog({ data, compareLegendary, initialFamilyId }: WeaponPanelProps & { data: WeaponPanelCatalog }) {
  const nightfarers = useNightfarerLevels();
  const { md } = Grid.useBreakpoint();
  const families = useMemo(() => catalogFamilies(data), [data]);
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
  const [effectId, setEffectId] = useState<number>();
  const [chosenSkill, setChosenSkill] = useState<number>();
  const selected =
    families.find(({ value }) => value === selectedFamily) ??
    (compareLegendary ? families.find((item) => item.rarity === 3) : undefined) ??
    families[0];
  const family = selected?.value;
  const variants = data.families[family] ?? [];
  const currentSelection = selection?.family === family ? selection : undefined;
  const variant = variants.find((id) => id === currentSelection?.variant) ?? variants[0];
  const weapon = data.weapons[variant];
  const sources = weapon ? getWeaponSources(weapon.familyId) : [];
  const qualities = weapon
    ? qualityOptions(weapon).filter((option) => !sources.length || sources.some((s) => s.minLevel <= option.level))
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
  const fixedArt =
    source?.value === 'invader' || source?.value === 'omen' ? undefined : __WEAPON_ENCHANTMENTS__.fixed[variant];
  const art = selectedRelic?.kind === 'skill' ? selectedRelic.targetId : (chosenSkill ?? fixedArt);
  const enchantment = weapon && weaponEnchantments(art, weapon.wepType);
  const active = enchantment?.effects.find((effect) => effect.effectIds[0] === effectId);
  const hasAttackBonus = !!(active?.flat || active?.physicalRate);
  const hitBuildup = active?.buildup;

  function resetEnchantment() {
    setChosenSkill(undefined);
    setEffectId(undefined);
  }

  function chooseWeapon(id: number, cursed: boolean) {
    if (id === family && cursed === (quality?.color === 'red')) return;
    const redVariant = cursed && data.families[id].find((key) => availableCurses(data.weapons[key]).length);
    setSelectedFamily(id);
    setSelection(
      redVariant
        ? {
            family: id,
            variant: redVariant,
            quality: `cursed-${availableCurses(data.weapons[redVariant])[0].level}`,
          }
        : undefined,
    );
    resetEnchantment();
    if (id !== family) {
      setRelicSelection(undefined);
      setAdditionSelection(undefined);
    }
  }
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
      {selected && (
        <WeaponPicker
          families={families}
          current={selected}
          legendary={compareLegendary}
          onChoose={chooseWeapon}
          actions={
            <>
              {weapon && panel && stats && (
                <ScalingCurveButton
                  current={{
                    title: `${weapon.name} · ${character} ${level} 级`,
                    uses: panelCurveUses(panel, stats.感应),
                  }}
                />
              )}
              <AttackBonusButton />
            </>
          }
        >
          {weapon && quality && (
            <WeaponSummary
              data={data}
              variant={variant}
              image={selected.image}
              quality={quality}
              source={source?.label}
              blessingHref={blessingHref}
              panel={panel}
              loading={!nightfarers}
              addition={addition}
              enchantment={enchantment}
              active={active}
              onToggle={setEffectId}
            />
          )}
        </WeaponPicker>
      )}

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
                    const nextSource = sourceFor(option, source?.value)?.value;
                    // 普通强化保留原有战技，降级或切换掉落来源时要重新检查候选。
                    const keepSkill =
                      fixedArt || (quality.color !== 'red' && option.color !== 'red' && option.level >= quality.level);
                    if (nextSource !== source?.value) resetEnchantment();
                    else if (!keepSkill) setEffectId(undefined);
                    setSelection({ family, variant, quality: value, source: nextSource });
                  }}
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
            {variants.length > 1 && (
              <div className={styles.options}>
                <span>武器质变</span>
                <div className={styles.choices} id="weapon-affinity" role="group" aria-label="武器质变">
                  {variants.map((id) => {
                    const label = AFFINITY_LABELS[data.weapons[id].affinity];
                    return (
                      <Button
                        key={id}
                        type="text"
                        aria-pressed={id === variant}
                        aria-label={label}
                        onClick={() => {
                          if (id === variant) return;
                          // 同一把武器质变后保留仍可用的战技，临时附魔重新选择。
                          setEffectId(undefined);
                          setSelection({ family, variant: id, quality: quality.value });
                        }}
                      >
                        {label.replace('质变', '')}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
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
                        onChange={(value) => {
                          const next = sources.find((s) => s.value === value);
                          if (!next) return;
                          const nextQuality = qualities.find(
                            (q) => q.color !== 'red' && q.level >= Math.max(quality.level, next.minLevel),
                          );
                          if (nextQuality) {
                            resetEnchantment();
                            setSelection({ family, variant, quality: nextQuality.value, source: value });
                          }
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
                          resetEnchantment();
                          if (!entryId || family === undefined) {
                            setRelicSelection(undefined);
                            return;
                          }
                          setRelicSelection({ family, entryId });
                        }}
                      />
                    </div>
                  )}
                </div>
                {relicConfig && relicConfig.additions.length > 0 && (
                  <div className={styles.options}>
                    <span>出击附加</span>
                    <div
                      className={styles.choices}
                      role="group"
                      id="weapon-relic-addition"
                      aria-label="出击遗物 · 附加属性或异常"
                    >
                      <Button type="text" aria-pressed={!addition} onClick={() => setAdditionSelection(undefined)}>
                        无
                      </Button>
                      {relicConfig.additions.map((option) => (
                        <Button
                          type="text"
                          key={option.value}
                          aria-label={option.label}
                          title={option.label}
                          aria-pressed={option.value === addition?.value}
                          onClick={() => setAdditionSelection({ family, entryId: option.value })}
                        >
                          {'element' in option ? DAMAGE_LABELS[option.element] : STATUS_LABELS[option.status]}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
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
            <details open className={styles.attackDetails}>
              <summary className={styles.sectionHeading}>
                <h3>
                  <RightOutlined aria-hidden />
                  攻击与防御
                </h3>
                <span>
                  防御强度 <strong>{format(guardBoost.total)}</strong>
                  {guardBoost.rate !== 1 && `（基础 ${format(guardBoost.base)} × ${guardBoost.rate}）`}
                </span>
              </summary>
              <Table
                key={`${variant}-${addition?.value ?? ''}-${active?.flat?.type ?? ''}`}
                rowKey="key"
                size="small"
                className={styles.attackTable}
                rowClassName={(row) => (row.enchantment ? styles.enchanted : '')}
                columns={damageColumns(!!addition, hasAttackBonus, !md)}
                dataSource={DAMAGE_ROWS.map((damage) => {
                  const part = panel && panelPart(panel, damage.key);
                  return {
                    ...damage,
                    raw: weapon[damage.attack],
                    guardRate: weapon[damage.guard],
                    part,
                    enchantment: part ? enchantmentBonus(part, active) : 0,
                  };
                })}
                pagination={false}
                expandable={{
                  columnWidth: 32,
                  rowExpandable: ({ part, enchantment }) => !!(part?.base || part?.relicOffset || enchantment),
                  expandedRowRender: ({ part, raw, enchantment }) =>
                    part && (
                      <div className={styles.notes}>
                        {!md && (
                          <p>
                            基础攻击力 {raw} · 能力补正加成 {format(part.bonus)}
                            {relicAdjustment(part) && ` · 遗物调整 ${relicAdjustment(part)}`}
                          </p>
                        )}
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
                        {active && enchantment > 0 && (
                          <p>
                            {active.branch ?? '附魔加成'}　
                            {active.flat
                              ? `${active.flat.power} × ${WEAPON_REFERENCE_PANEL_RATE}`
                              : `（${format(part.base)} + ${format(part.bonus)}） × ${format(part.relicRate * 100)}% × ${format(((active.physicalRate ?? 1) - 1) * 100)}% × ${WEAPON_REFERENCE_PANEL_RATE}`}{' '}
                            = +{format(enchantment)}
                            ，持续 {active.duration} 秒。
                          </p>
                        )}
                        <p>{referenceFormula(part, enchantment)}</p>
                      </div>
                    ),
                }}
                scroll={{ x: md ? 684 + (addition ? 96 : 0) + (hasAttackBonus ? 96 : 0) : hasAttackBonus ? 312 : 256 }}
              />
            </details>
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
            {(meters.length > 0 || hitBuildup) && (
              <>
                <div className={styles.sectionHeading}>
                  <h3>
                    {hitBuildup
                      ? '武器与附魔异常量表'
                      : addition && 'status' in addition
                        ? '武器异常量表（含遗物附加）'
                        : '武器自带异常量表'}
                  </h3>
                  {meters.length > 0 && <span>感应 {stats?.感应} 点 · 按 100% 量表倍率试算</span>}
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
                  {hitBuildup && (
                    <div>
                      <dt className={styles.damageLabel}>附魔 · {buildupLabel(hitBuildup.status)}</dt>
                      <dd>
                        <strong>+{hitBuildup.amount}</strong>
                      </dd>
                      <dd className={styles.points}>
                        {enchantment?.name} · 武器命中效果 {hitBuildup.effectId}，按单次参数单列。
                      </dd>
                    </div>
                  )}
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
                        hasEnchantment={!!enchantment?.effects.some((effect) => effect.blessing)}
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
                            selection={chosenSkill}
                            onSkillResolved={setChosenSkill}
                            activeEnchantment={active}
                            onEnchantmentChange={(id, nextEffectId) => {
                              setChosenSkill(id);
                              setEffectId(nextEffectId);
                            }}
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
                      columns={comparisonColumns(panel, active)}
                      showSorterTooltip={false}
                      dataSource={characters}
                      loading={!nightfarers}
                      locale={{ emptyText: '没有可用的角色数据' }}
                      rowClassName={(row) => (row.name === character ? styles.selectedCharacter : '')}
                      pagination={false}
                      scroll={{ x: 741 + (spell ? 112 : 0) + (meters.length + (hitBuildup ? 1 : 0)) * 160 }}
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
          后对合计向下取整。分项最多保留两位小数。
        </p>
        <p>
          附魔按专注值充足时预览。固定攻击力单列，物理攻击力倍率计入参考面板，命中附加的异常量表单列。伤害倍率不计入攻击力，战技各命中段独立结算。
        </p>
        <p>小盾、中盾、大盾和火把的防御强度随强化提升。此处按装备自身的强化倍率计算，未计持握、附魔和角色效果。</p>
        <p>
          试算使用当前等级和转职配置的能力点。未选中的庇佑、动作倍率、外部增益与目标减伤另行结算。红色品质使用该诅咒实例的基础强化等级，词条效果另计。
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

import { useState } from 'react';
import { Button, Empty, Modal, Select, Table, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { DAMAGE_LABELS } from '@/assets/icons/damage';
import { STATUS_LABELS } from '@/assets/icons/status';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import StatusIcon from '@/components/common/StatusIcon';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import skillData from '@/data/zh-CN/weapon-skill-preview.json';
import { calculateWeaponSkillHit, WEAPON_REFERENCE_PANEL_RATE } from '@/features/weapons/weaponPanel';
import { getWeaponSkillOptions, getWeaponSkillSample } from '@/features/weapons/weaponSkillOptions';
import type { DamageType, WeaponPanelParameters, WeaponSkillCatalog, WeaponSkillHit, WeaponSource } from '@/types';
import { renderComparisonName, type ComparisonRow } from './weaponCharacters';
import styles from './weaponPanelView.module.css';

const CATALOG: WeaponSkillCatalog = skillData as WeaponSkillCatalog;
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format;

type HitResult = ReturnType<typeof calculateWeaponSkillHit>;
type HitRow = WeaponSkillHit & HitResult;

function damageName(type: DamageType | 'physical' | undefined) {
  return type === undefined || type === 'physical' ? '物理' : DAMAGE_LABELS[type];
}

const hitColumns = (compare: (id: number) => void): TableColumnsType<HitRow> => [
  {
    title: '命中段',
    key: 'name',
    width: 96,
    render: (_, row) => {
      const motion = [...new Set(row.parts.map((part) => part.motion).filter(Boolean))];
      const ratio = motion.length === 1 ? ` · ${motion[0]}%` : '';
      return (
        <span className={styles.skillHitName}>
          {row.name}
          {row.variant === 'reference' && <Tag>旧表{ratio}</Tag>}
          {row.variant === 'alternate' && <Tag>候选{ratio}</Tag>}
        </span>
      );
    },
  },
  {
    title: '分项',
    key: 'parts',
    render: (_, row) => (
      <div className={styles.skillDamage}>
        {row.parts.map((part) => (
          <span className={styles.damageLabel} key={part.damageType}>
            {part.attackType && <DamageTypeIcon type={part.attackType} size={16} />}
            {damageName(part.attackType)} {format(part.reference)}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: '参考合计',
    dataIndex: 'referenceTotal',
    width: 86,
    align: 'right',
    render: (value: number, row) => (
      <Button
        type="link"
        size="small"
        className={styles.compareHit}
        aria-label={`对比${row.name}，当前参考合计 ${format(value)}`}
        onClick={() => compare(row.attackId)}
      >
        <strong>{format(value)}</strong>
      </Button>
    ),
  },
];

function HitCalculation({ row, reinforceId, baseAtkRate }: { row: HitRow; reinforceId: number; baseAtkRate: number }) {
  return (
    <div className={styles.skillCalculation}>
      {row.parts.map((part) => {
        const scaling = part.scaling.filter(({ weight }) => weight !== 0);
        return (
          <div key={part.damageType}>
            <strong>{damageName(part.attackType)}</strong>
            {part.motion > 0 && (
              <p>
                A 类　武器分项 {format(part.weaponAttack)} × {part.motion}% = {format(part.weaponContribution)}
              </p>
            )}
            {part.hitBase > 0 && (
              <>
                <p>
                  B 类　{part.hitBase} × {format(baseAtkRate)}
                  {!row.baseOnly && ` + 补正 ${format(part.bonus)}`} = {format(part.base + part.bonus)}
                </p>
                <p>
                  {row.baseOnly
                    ? `缺少补正行 ${row.correctionId}，仅计算强化后的基值`
                    : scaling.length
                      ? `${part.curveId} 号曲线 · ${scaling
                          .map(
                            ({ stat, points, weight, growth }) =>
                              `${stat} ${points}（${format(weight)}% × ${format(growth)}%）`,
                          )
                          .join(' / ')}`
                      : '该分项无能力补正'}
                </p>
              </>
            )}
            <p>
              参考分项 {format(part.weaponContribution + part.base + part.bonus)} × {WEAPON_REFERENCE_PANEL_RATE} ={' '}
              {format(part.reference)}
            </p>
          </div>
        );
      })}
      {row.weaponStatusRate !== undefined && <p>武器异常量表累积倍率 {row.weaponStatusRate}%</p>}
      {row.weaponBuildup.map(({ status, total }) => (
        <p key={status}>
          <StatusIcon status={status} size={16} /> 武器自带部分累积 {format(total)} 点{STATUS_LABELS[status]}量表
        </p>
      ))}
      <p className={styles.notes}>
        强化行 {reinforceId} · 行为 {row.behaviorId}
        {row.bulletChain
          ? ` · 弹体 ${row.bulletChain.join(' → ')}`
          : row.bulletId !== undefined && ` · 弹体 ${row.bulletId}`}{' '}
        · 攻击行 {row.attackId}
        {row.correctionId >= 0
          ? ` · 补正覆盖 ${row.correctionId}`
          : row.parts.some(({ hitBase }) => hitBase > 0) && ` · 沿用武器补正 ${row.effectiveCorrectionId}`}
      </p>
    </div>
  );
}

function SkillBuff({ buff }: { buff: NonNullable<WeaponSkillCatalog['skills'][number]['buff']> }) {
  return (
    <>
      <dl className={styles.skillBuff}>
        <div>
          <dt>攻击力</dt>
          <dd>+{format((buff.attackRate - 1) * 100)}%</dd>
        </div>
        <div>
          <dt>所受伤害</dt>
          <dd>−{format((1 - buff.damageTakenRate) * 100)}%</dd>
        </div>
        <div>
          <dt>持续</dt>
          <dd>{buff.duration} 秒</dd>
        </div>
      </dl>
      <p className={styles.notes}>
        纯增益 · 行为 {buff.behaviorId} · 弹体 {buff.bulletId} · 特殊效果 {buff.effectId}
      </p>
    </>
  );
}

interface WeaponSkillPreviewProps {
  parameters: WeaponPanelParameters;
  weaponId: number;
  familyId: number;
  level: number;
  cursed: boolean;
  source?: WeaponSource;
  current: ComparisonRow;
  characters: ComparisonRow[];
  forcedSkillName?: string;
  relicLabel?: string;
}

function HitComparison({
  hit,
  skillName,
  parameters,
  weaponId,
  current,
  characters,
  onClose,
}: Pick<WeaponSkillPreviewProps, 'parameters' | 'weaponId' | 'current' | 'characters'> & {
  hit: WeaponSkillHit;
  skillName: string;
  onClose: () => void;
}) {
  const data = characters.map(({ name, converted, panel, stats }) => {
    const { parts, referenceTotal } = calculateWeaponSkillHit(
      parameters,
      CATALOG.attackElementCorrections,
      weaponId,
      panel,
      stats,
      hit,
    );
    const weapon = parts.reduce((sum, part) => sum + part.weaponContribution, 0) * WEAPON_REFERENCE_PANEL_RATE;
    const independent = parts.reduce((sum, part) => sum + part.base + part.bonus, 0) * WEAPON_REFERENCE_PANEL_RATE;
    return { name, converted, weapon, independent, referenceTotal };
  });
  return (
    <Modal open title={`${skillName} · ${hit.name}`} footer={null} onCancel={onClose} width={630} zIndex={1100}>
      <p className={styles.notes}>A 类取自武器面板，B 类为独立攻击。按同一武器配置和等级对比，保留各自的转职设置。</p>
      {hit.baseOnly && <p className={styles.notes}>此段缺少补正行 {hit.correctionId}，独立攻击只计算强化基值。</p>}
      <Table
        className={styles.hitComparison}
        rowKey="name"
        size="small"
        pagination={false}
        showSorterTooltip={false}
        dataSource={data}
        rowClassName={(row) => (row.name === current.name ? styles.selectedCharacter : '')}
        scroll={{ x: 'max-content' }}
        columns={[
          {
            title: '渡夜者',
            key: 'name',
            render: renderComparisonName,
          },
          ...(
            [
              ['weapon', 'A 类'],
              ['independent', 'B 类'],
              ['referenceTotal', '合计'],
            ] as const
          ).map(([key, title]) => ({
            title,
            key,
            dataIndex: key,
            align: 'right' as const,
            sorter: (a: (typeof data)[number], b: (typeof data)[number]) => a[key] - b[key],
            defaultSortOrder: key === 'referenceTotal' ? ('descend' as const) : undefined,
            render: (value: number) => (key === 'referenceTotal' ? <strong>{format(value)}</strong> : format(value)),
          })),
        ]}
      />
    </Modal>
  );
}

export default function WeaponSkillPreview({
  parameters,
  weaponId,
  familyId,
  level,
  cursed,
  source,
  current,
  characters,
  forcedSkillName,
  relicLabel,
}: WeaponSkillPreviewProps) {
  const { panel, stats } = current;
  const [selection, setSelection] = useState<number>();
  const [compareId, setCompareId] = useState<number>();
  const options = getWeaponSkillOptions(CATALOG, weaponId, level, cursed, source);
  const forcedSkillId = forcedSkillName
    ? Object.keys(CATALOG.skills).find((id) => CATALOG.skills[Number(id)].name === forcedSkillName)
    : undefined;
  const forced = forcedSkillId !== undefined;
  const previewArt = CATALOG.weapons[weaponId]?.previewArt;
  const value =
    forcedSkillId !== undefined
      ? Number(forcedSkillId)
      : (options.find((option) => option.value === selection)?.value ??
        options.find((option) => option.value === previewArt)?.value ??
        options.find((option) => CATALOG.skills[option.value].sampleFamilyId === familyId)?.value ??
        options[0]?.value);
  const skill = CATALOG.skills[value];
  if (!skill) return <Empty description="当前品质暂无可核验的战技来源" />;

  const sample = getWeaponSkillSample(skill, familyId);
  const comparing = sample?.hits?.find((hit) => hit.attackId === compareId);
  const rows = (sample?.hits ?? []).map((hit) => ({
    ...hit,
    ...calculateWeaponSkillHit(parameters, CATALOG.attackElementCorrections, weaponId, panel, stats, hit),
  }));
  const dot = sample?.hits?.find((hit) => hit.damageOverTime)?.damageOverTime;
  const enchantment = sample?.enchantment;
  const fullHit = sample?.fullHit;
  const fullHitValue = fullHit
    ? rows
        .filter(({ attackId }) => fullHit.attackIds.includes(attackId))
        .reduce((sum, hit) => sum + hit.referenceTotal, 0)
    : undefined;
  return (
    <div className={styles.skillPreview}>
      <div className={styles.skillToolbar}>
        {forced ? (
          <div className={styles.weaponTitle}>
            <strong>{skill.name}</strong>
            {!skill.noSkill && <Tag color="gold">遗物改写</Tag>}
          </div>
        ) : options.length > 1 ? (
          <div className={styles.field}>
            <label htmlFor="weapon-skill-choice">战技候选</label>
            <Select
              id="weapon-skill-choice"
              value={value}
              options={options}
              onChange={setSelection}
              showSearch={{ optionFilterProp: 'label' }}
            />
          </div>
        ) : (
          <div className={styles.weaponTitle}>
            <strong>{skill.name}</strong>
            {!skill.noSkill && <Tag>固定战技</Tag>}
          </div>
        )}
        {!skill.noSkill && skill.fp >= 0 && (
          <span className={styles.points}>
            消耗专注值{' '}
            {skill.branchCosts?.map(({ label, cost }) => `${label} ${cost}`).join(' · ') ??
              `${skill.fp}${skill.followupFp > 0 ? ` · ${skill.followupLabel ?? '续发'} ${skill.followupFp}` : ''}`}
          </span>
        )}
      </div>
      {forced && (
        <p className={styles.notes}>{relicLabel ? `已按出击遗物「${relicLabel}」` : '已按出击遗物'}改写战技。</p>
      )}
      {skill.description && <p className={styles.notes}>{skill.description}</p>}
      {sample?.metrics && (
        <dl className={styles.skillBuff}>
          {Object.entries(sample.metrics).map(([label, result]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{result}</dd>
            </div>
          ))}
        </dl>
      )}
      {sample?.buff ? (
        <>
          <SkillBuff buff={sample.buff} />
          <p className={styles.notes}>{skill.note}</p>
        </>
      ) : rows.length > 0 ? (
        <>
          <div className={styles.notes}>点击参考合计，对比全部渡夜者在该命中段的攻击力。</div>
          <Table
            key={`${value}-${familyId}`}
            rowKey="attackId"
            size="small"
            tableLayout="fixed"
            pagination={false}
            columns={hitColumns(setCompareId)}
            dataSource={rows}
            expandable={{
              columnWidth: 32,
              expandedRowRender: (row) => (
                <HitCalculation
                  row={row}
                  reinforceId={panel.reinforceId}
                  baseAtkRate={parameters.reinforcements[panel.reinforceId].baseAtkRate}
                />
              ),
            }}
            scroll={{ x: 300 }}
          />
          {comparing && (
            <HitComparison
              skillName={skill.name}
              hit={comparing}
              current={current}
              characters={characters}
              parameters={parameters}
              weaponId={weaponId}
              onClose={() => setCompareId(undefined)}
            />
          )}
          {fullHit && fullHitValue !== undefined && (
            <div className={styles.skillSequenceTotal}>
              {fullHit.label}参考合计 <strong>{format(fullHitValue)}</strong>
            </div>
          )}
          <div className={styles.notes}>
            {enchantment && (
              <p>
                附魔增加 {enchantment.attack} 点{damageName(enchantment.damageType)}攻击参数，参考换算为 +
                {format(enchantment.attack * WEAPON_REFERENCE_PANEL_RATE)}，持续 {enchantment.duration} 秒。特殊效果{' '}
                {enchantment.effectIds.join(' / ')}。
              </p>
            )}
            {dot && (
              <p>
                持续扣血效果每 {dot.motionInterval} 秒扣除目标最大生命值的 {format(dot.changeHpRate)}% +{' '}
                {dot.changeHpPoint}，持续 {dot.effectEndurance} 秒。连续命中的刷新与叠加待实测。
              </p>
            )}
            {sample?.note && <p>{renderImpulseText(sample.note)}</p>}
            <p>
              参考攻击力按各命中段单独试算，使用 ×{WEAPON_REFERENCE_PANEL_RATE} 口径。目标减伤、取整及实战扣血待核验。
            </p>
          </div>
        </>
      ) : (
        !skill.noSkill && <p className={styles.notes}>{sample?.note ?? '该武器可获得此战技，命中段与数值待核验。'}</p>
      )}
      {sample?.source && <p className={styles.notes}>{sample.source}</p>}
    </div>
  );
}

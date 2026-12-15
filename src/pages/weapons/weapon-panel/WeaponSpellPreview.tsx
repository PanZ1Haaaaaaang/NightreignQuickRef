import { useState } from 'react';
import { Button, Empty, Modal, Select, Table, Tag } from 'antd';
import { DAMAGE_LABELS } from '@/assets/icons/damage';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import supportSpells from '@/data/zh-CN/support-spells.json';
import catalog from '@/data/zh-CN/weapon-spell-preview.json';
import { calculateSpellHit, getWeaponSpellSlots, WEAPON_REFERENCE_PANEL_RATE } from '@/features/weapons/weaponPanel';
import type { WeaponSource, WeaponSpellCatalog, WeaponSpellHit } from '@/types';
import { renderComparisonName, type ComparisonRow } from './weaponCharacters';
import styles from './weaponPanelView.module.css';

const CATALOG: WeaponSpellCatalog = catalog as WeaponSpellCatalog;
const SUPPORT = new Map(
  Object.values(supportSpells)
    .flat()
    .map((row) => [row.名称, row]),
);
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format;
type Spell = WeaponSpellCatalog['spells'][number];
type PreviewProps = {
  weaponId: number;
  level: number;
  cursed: boolean;
  source?: WeaponSource;
  current: ComparisonRow;
  characters: ComparisonRow[];
  forcedFirstSpellName?: string;
  relicLabel?: string;
};

function SpellEffect({
  spell,
  scaling,
  compare,
}: {
  spell: Spell;
  scaling: number;
  compare: (hit: WeaponSpellHit) => void;
}) {
  if ('support' in spell) {
    const effect = SUPPORT.get(spell.name);
    if (!effect) return <Empty description="暂无效果说明" />;
    return (
      <div className={styles.skillCalculation}>
        <div>{renderImpulseText(effect.效果)}</div>
        <div className={styles.notes}>
          {effect.持续时间 && effect.持续时间 !== '/' && <span>持续时间 {effect.持续时间}</span>}
          {effect.备注 && renderImpulseText(effect.备注)}
        </div>
      </div>
    );
  }
  if ('mist' in spell) {
    const { interval, hp, duration } = spell.mist;
    return (
      <div>
        雾中每 {interval} 秒扣减 {hp} 点生命值。单次附加的效果持续 {duration} 秒，不计魔法加成。
      </div>
    );
  }
  return (
    <Table
      size="small"
      pagination={false}
      rowKey={(row) => row.hit.attackIds[0]}
      dataSource={spell.hits.map((hit) => ({ hit, ...calculateSpellHit(hit, scaling) }))}
      columns={[
        { title: '命中段', key: 'hit', className: styles.spellHitName, render: (_, row) => row.hit.name },
        {
          title: '基础威力',
          key: 'base',
          render: (_, row) => (
            <div className={styles.skillDamage}>
              {row.parts.map(({ type, base }) => (
                <span className={styles.damageLabel} key={type}>
                  <DamageTypeIcon type={type} size={16} />
                  {DAMAGE_LABELS[type]} {base}
                </span>
              ))}
            </div>
          ),
        },
        {
          title: '参考攻击力',
          key: 'reference',
          align: 'right',
          width: 100,
          render: (_, { hit, referenceTotal }) => (
            <Button
              type="link"
              size="small"
              className={styles.compareHit}
              aria-label={`对比${spell.name}的${hit.name}，参考攻击力 ${format(referenceTotal)}`}
              onClick={() => compare(hit)}
            >
              <strong>{format(referenceTotal)}</strong>
            </Button>
          ),
        },
      ]}
    />
  );
}

export default function WeaponSpellPreview({
  weaponId,
  level,
  cursed,
  source,
  current,
  characters,
  forcedFirstSpellName,
  relicLabel,
}: PreviewProps) {
  const [choice, setChoice] = useState<number>();
  const [comparison, setComparison] = useState<{ spell: Spell; hit: WeaponSpellHit }>();
  const scaling = current.panel.spellScaling;
  const slots = getWeaponSpellSlots(CATALOG, weaponId, level, cursed, source);
  const forcedFirstSpellId = forcedFirstSpellName
    ? Object.keys(CATALOG.spells).find((id) => CATALOG.spells[Number(id)].name === forcedFirstSpellName)
    : undefined;
  if (!slots?.second.length || !scaling) return <Empty description="暂无该品质的法术配置" />;
  const first = forcedFirstSpellId !== undefined ? Number(forcedFirstSpellId) : slots.first;
  const second = choice !== undefined && slots.second.includes(choice) ? choice : slots.second[0];
  const selectable = slots.second.length > 1;
  const hasHits = [first, second].some((id) => 'hits' in CATALOG.spells[id]);
  return (
    <div className={styles.skillPreview}>
      <div className={styles.spellSlots}>
        {[first, second].map((id, index) => {
          const spell = CATALOG.spells[id];
          const canChoose = index === 1 && selectable;
          const label = index === 0 ? '第一栏' : '第二栏';
          return (
            <section key={label} className={styles.spellCard} aria-label={label}>
              <div className={styles.sectionHeading}>
                <Tag color={canChoose ? 'blue' : 'default'}>
                  {label} · {canChoose ? `${slots.second.length} 个候选` : '固定'}
                </Tag>
                {index === 0 && forcedFirstSpellId !== undefined && <Tag color="gold">遗物改写</Tag>}
                <span>
                  消耗专注值 {spell.fp}
                  {spell.loopFp && ` · 持续消耗 ${spell.loopFp}`}
                </span>
              </div>
              {canChoose ? (
                <Select
                  id="weapon-spell-choice"
                  aria-label="第二栏法术"
                  showSearch={{ optionFilterProp: 'label' }}
                  value={id}
                  options={slots.second.map((value) => ({ value, label: CATALOG.spells[value].name }))}
                  onChange={setChoice}
                />
              ) : (
                <strong className={styles.spellName}>{spell.name}</strong>
              )}
              <SpellEffect spell={spell} scaling={scaling.total} compare={(hit) => setComparison({ spell, hit })} />
            </section>
          );
        })}
      </div>
      <div className={styles.notes}>
        {hasHits && (
          <p>
            单次参考攻击力 = 基础威力 × {WEAPON_REFERENCE_PANEL_RATE} × {scaling.label} {scaling.total}%。
            各段单独试算，不保证全部命中。未计敌方防御、额外增伤和异常效果。点击数值可对比全部渡夜者。
          </p>
        )}
        {forcedFirstSpellId !== undefined && (
          <p>{relicLabel ? `已按出击遗物「${relicLabel}」` : '已按出击遗物'}替换第一栏；第二栏不受该词条影响。</p>
        )}
        {selectable && (
          <p>
            第二栏汇总{source === 'invader' ? '黑夜入侵者掉落配置' : cursed ? '诅咒武器配置' : '当前品质与强化前配置'}
            中的法术候选，仅供试算。实际法术以拿到的武器为准。
          </p>
        )}
        {first === second && <p>当前两栏显示同一法术，游戏内能否同时出现仍需验证。</p>}
      </div>
      {comparison && (
        <Modal
          open
          title={`${comparison.spell.name} · ${comparison.hit.name}`}
          footer={null}
          onCancel={() => setComparison(undefined)}
          width={560}
          zIndex={1100}
        >
          <div className={styles.notes}>
            {calculateSpellHit(comparison.hit, scaling.total).parts.map(({ type, base, reference }) => (
              <p key={type}>
                {current.name} · {DAMAGE_LABELS[type]}　{base} × {WEAPON_REFERENCE_PANEL_RATE} × {scaling.total}% ≈{' '}
                {format(reference)}
              </p>
            ))}
            <p>按当前等级和各自的转职设置对比。命中参数 {comparison.hit.attackIds.join(' / ')}</p>
          </div>
          <Table
            className={styles.hitComparison}
            rowKey="name"
            size="small"
            pagination={false}
            showSorterTooltip={false}
            rowClassName={(row) => (row.name === current.name ? styles.selectedCharacter : '')}
            dataSource={characters.map(({ name, converted, panel }) => {
              const value = panel.spellScaling?.total ?? 0;
              return { name, converted, value, total: calculateSpellHit(comparison.hit, value).referenceTotal };
            })}
            columns={[
              { title: '渡夜者', key: 'name', render: renderComparisonName },
              { title: scaling.label, dataIndex: 'value', align: 'right', sorter: (a, b) => a.value - b.value },
              {
                title: '参考攻击力',
                dataIndex: 'total',
                align: 'right',
                sorter: (a, b) => a.total - b.total,
                defaultSortOrder: 'descend',
                render: (value: number) => <strong>{format(value)}</strong>,
              },
            ]}
          />
        </Modal>
      )}
    </div>
  );
}

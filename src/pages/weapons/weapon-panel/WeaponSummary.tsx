import { Button, Popover, Spin, Tag, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import magicFire from '@/assets/Negations/s40125.webp';
import { DAMAGE_LABELS } from '@/assets/icons/damage';
import { STATUS_LABELS } from '@/assets/icons/status';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import GameIcon from '@/components/common/GameIcon';
import StatusIcon from '@/components/common/StatusIcon';
import {
  attackAttribute,
  enchantedReference,
  flatEnchantmentBonus,
  panelElements,
  type weaponEnchantments,
} from '@/features/weapons/weaponAttributes';
import type { WeaponRelicAddition } from '@/features/weapons/weaponRelics';
import type { WeaponEnchantment, WeaponPanelCatalog } from '@/types';
import EnchantmentControl, { EnchantmentText } from './EnchantmentControl';
import { WEAPON_CATEGORIES } from './weaponCatalog';
import type { ComparisonRow } from './weaponCharacters';
import styles from './weaponPanelView.module.css';

interface Props {
  data: WeaponPanelCatalog;
  variant: number;
  image?: string;
  quality: { color: string; label: string };
  source?: string;
  blessingHref?: string;
  panel?: ComparisonRow['panel'];
  loading: boolean;
  addition?: WeaponRelicAddition;
  enchantment: ReturnType<typeof weaponEnchantments>;
  active?: WeaponEnchantment;
  onToggle: (id?: number) => void;
}

function attributeLabel(value: ReturnType<typeof attackAttribute>) {
  if (!value) return '无属性';
  if (value === 'magic' || value === 'fire' || value === 'lightning' || value === 'holy') {
    return (
      <>
        <DamageTypeIcon type={value} />
        {DAMAGE_LABELS[value]}
      </>
    );
  }
  return (
    <>
      <StatusIcon status={value} />
      {STATUS_LABELS[value]}
    </>
  );
}

export default function WeaponSummary({
  data,
  variant,
  image,
  quality,
  source,
  blessingHref,
  panel,
  loading,
  addition,
  enchantment,
  active,
  onToggle,
}: Props) {
  const weapon = data.weapons[variant];
  const elements = panelElements(weapon, addition);
  const statuses = new Set(panel?.buildup.map(({ status }) => status));
  if (active?.buildup) statuses.add(active.buildup.status);
  const expression = attackAttribute(data, variant, addition, active);
  const spell = panel?.spellScaling;
  const extra = flatEnchantmentBonus(active);
  const loadingValue = loading ? <Spin size="small" /> : '—';
  return (
    <div className={styles.catalogBody}>
      <div className={styles.artwork} data-quality={quality.color}>
        {image ? (
          <GameIcon className={styles.portrait} src={image} size={104} alt={weapon.name} loading="lazy" />
        ) : (
          <span>{WEAPON_CATEGORIES[weapon.wepType]}</span>
        )}
      </div>
      <div className={styles.identity}>
        <div className={styles.weaponName}>
          <h2>{weapon.name}</h2>
          <div className={styles.category}>
            {image && WEAPON_CATEGORIES[weapon.wepType]}
            <Tag color={quality.color} className={styles.qualityTag}>
              {quality.label}
            </Tag>
            {source && <Tag>{source}</Tag>}
            {blessingHref && (
              <Button href={blessingHref} type="link" size="small">
                查看庇佑
              </Button>
            )}
          </div>
        </div>
        {enchantment && (
          <div className={styles.enchant}>
            {enchantment.effects.length > 1 && <span className={styles.points}>{enchantment.name}</span>}
            <EnchantmentControl group={enchantment} active={active} onChange={onToggle} />
            {active && (
              <span className={styles.points}>
                <EnchantmentText effect={active} />
              </span>
            )}
          </div>
        )}
      </div>
      <div className={styles.totals} aria-live="polite">
        {spell && (
          <div className={styles.total}>
            <span>{spell.label}</span>
            <strong>{spell.total}</strong>
          </div>
        )}
        <div className={styles.total}>
          <div className={styles.totalLabel}>
            {spell ? '近战参考面板' : '参考面板'}
            <Popover
              trigger="click"
              title={<div className={styles.damageLabel}>攻击表达属性　{attributeLabel(expression)}</div>}
              content={
                <div className={styles.expression}>
                  供判断夜王弱点累积时参考。这里按武器直接命中计算，战技、法术和弹体另看各自的命中判定。
                </div>
              }
            >
              <Button size="small" type="text" icon={<InfoCircleOutlined />} aria-label="查看攻击表达属性" />
            </Popover>
          </div>
          {panel ? (
            <div className={styles.power}>
              <div className={styles.damageLabel}>
                {elements.map((element) => {
                  const label = element === 'magicFire' ? '魔力与火焰' : DAMAGE_LABELS[element];
                  return (
                    <Tooltip title={label} key={element}>
                      <span className={styles.damageLabel}>
                        {element === 'magicFire' ? (
                          <GameIcon src={magicFire} alt={label} size={23} />
                        ) : (
                          <DamageTypeIcon type={element} alt={label} size={23} />
                        )}
                      </span>
                    </Tooltip>
                  );
                })}
                <strong>{enchantedReference(panel, active)}</strong>
              </div>
              {active?.flat && (
                <Tooltip
                  title={`${enchantment?.name} · 参考 +${Number(extra.toFixed(2))} · 持续 ${active.duration} 秒`}
                >
                  <span className={styles.extra}>
                    +{' '}
                    <DamageTypeIcon
                      type={active.flat.type === 'physical' ? 'standard' : active.flat.type}
                      alt={active.flat.type === 'physical' ? '物理' : DAMAGE_LABELS[active.flat.type]}
                      size={21}
                    />
                    {Math.floor(extra)}
                  </span>
                </Tooltip>
              )}
            </div>
          ) : (
            loadingValue
          )}
        </div>
        <div className={styles.total}>
          <span>异常状态</span>
          <div className={styles.statuses}>
            {panel
              ? statuses.size
                ? [...statuses].map((status) => (
                    <span key={status} className={styles.damageLabel}>
                      <StatusIcon status={status} size={20} />
                      {STATUS_LABELS[status]}
                    </span>
                  ))
                : '—'
              : loadingValue}
          </div>
        </div>
      </div>
    </div>
  );
}

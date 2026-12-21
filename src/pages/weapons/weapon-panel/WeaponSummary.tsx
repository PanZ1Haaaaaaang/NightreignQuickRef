import { Button, Checkbox, Popover, Spin, Tag, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import magicFire from '@/assets/Negations/s40125.webp';
import { DAMAGE_LABELS } from '@/assets/icons/damage';
import { STATUS_LABELS } from '@/assets/icons/status';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import GameIcon from '@/components/common/GameIcon';
import StatusIcon from '@/components/common/StatusIcon';
import { attackAttribute, enchantmentBonus, panelElements } from '@/features/weapons/weaponAttributes';
import type { WeaponRelicAddition } from '@/features/weapons/weaponRelics';
import type { WeaponPanelCatalog } from '@/types';
import { WEAPON_CATEGORIES } from './weaponCatalog';
import type { ComparisonRow } from './weaponCharacters';
import styles from './weaponPanelView.module.css';

type Enchantment = (typeof __WEAPON_ENCHANTMENTS__.skills)[number];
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
  enchantment: Enchantment;
  enabled: boolean;
  onToggle: (checked: boolean) => void;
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
  enabled,
  onToggle,
}: Props) {
  const weapon = data.weapons[variant];
  const active = enabled ? enchantment : undefined;
  const elements = panelElements(weapon, addition);
  const statuses = new Set(panel?.buildup.map(({ status }) => status));
  if (active?.hitStatus) statuses.add(active.hitStatus);
  const expression = attackAttribute(data, variant, addition, active);
  const spell = panel?.spellScaling;
  const extra = active ? enchantmentBonus(active.damageType, active) : 0;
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
        {enchantment && (
          <Checkbox className={styles.enchant} checked={enabled} onChange={(event) => onToggle(event.target.checked)}>
            {enchantment.name}附魔
          </Checkbox>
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
                <strong>{panel.referenceTotal}</strong>
              </div>
              {active && (
                <Tooltip title={`${active.name} · 持续 ${active.duration} 秒`}>
                  <span className={styles.extra}>
                    +{' '}
                    <DamageTypeIcon
                      type={active.damageType === 'physical' ? 'standard' : active.damageType}
                      alt={active.damageType === 'physical' ? '物理' : DAMAGE_LABELS[active.damageType]}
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

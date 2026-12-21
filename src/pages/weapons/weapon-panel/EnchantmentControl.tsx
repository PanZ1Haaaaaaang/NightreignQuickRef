import { Checkbox, Segmented } from 'antd';
import { DAMAGE_LABELS } from '@/assets/icons/damage';
import { STATUS_LABELS } from '@/assets/icons/status';
import { flatEnchantmentBonus, type weaponEnchantments } from '@/features/weapons/weaponAttributes';
import type { WeaponEnchantment } from '@/types';
import styles from './weaponPanelView.module.css';

type Group = NonNullable<ReturnType<typeof weaponEnchantments>>;

// 共鸣愤怒的倍率为 1.125，保留三位小数避免将 12.5% 显示为 13%。
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 }).format;
const percent = (rate: number) => `${format(Math.abs(rate - 1) * 100)}%`;

function damageLabel({ flat }: WeaponEnchantment) {
  return !flat || flat.type === 'physical' ? '物理' : DAMAGE_LABELS[flat.type];
}

/** 固定攻击力在图鉴数值旁单列，其他效果保留自己的单位。 */
export function EnchantmentText({ effect, detail }: { effect: WeaponEnchantment; detail?: boolean }) {
  const { flat, physicalRate, damageRate, criticalRate, buildup, guard } = effect;
  const parts: string[] = [];
  if (detail && flat) {
    parts.push(`${damageLabel(effect)}攻击参数 +${flat.power}（参考换算为 +${format(flatEnchantmentBonus(effect))}）`);
  }
  if (physicalRate) parts.push(`物理攻击力 +${percent(physicalRate)}`);
  if (buildup) parts.push(`命中时${STATUS_LABELS[buildup.status]}量表 +${buildup.amount}`);
  if (damageRate) {
    parts.push(`${criticalRate ? '下一击' : '自身伤害'} ×${format(damageRate)}`);
    if (criticalRate) parts.push(`致命一击 ×${format(criticalRate)}`);
  }
  if (guard) parts.push(`防御耗精 −${percent(guard.staminaRate)}`, `弹刀力 ×${format(guard.hardnessRate)}`);
  parts.push(`${detail ? '持续 ' : ''}${effect.duration} 秒`);
  return parts.join(' · ');
}

interface Props {
  group: Group;
  active?: WeaponEnchantment;
  onChange: (id?: number) => void;
  inPreview?: boolean;
}

export default function EnchantmentControl({ group, active, onChange, inPreview }: Props) {
  const { name, effects } = group;
  const first = effects[0];
  if (effects.length > 1) {
    return (
      <Segmented
        className={styles.branches}
        size="small"
        aria-label={`${name}附魔`}
        value={active?.effectIds[0] ?? 0}
        options={[
          { label: '无附魔', value: 0 },
          ...effects.map((effect) => ({
            label: `${effect.branch} · ${damageLabel(effect)}`,
            value: effect.effectIds[0],
          })),
        ]}
        onChange={(value) => onChange(value || undefined)}
      />
    );
  }

  const kind = first.guard ? '强化' : first.damageRate ? '增益' : '附魔';
  return (
    <Checkbox checked={!!active} onChange={(event) => onChange(event.target.checked ? first.effectIds[0] : undefined)}>
      {inPreview ? `在武器面板预览${kind}` : name + kind}
    </Checkbox>
  );
}

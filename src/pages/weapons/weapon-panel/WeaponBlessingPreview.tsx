import { useState } from 'react';
import { InputNumber, Tag } from 'antd';
import EntryStatusIcon from '@/components/common/EntryStatusIcon';
import { BlessingHitBonuses } from '@/components/common/WeaponHitBonuses';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import { attackBonusHint } from '@/features/weapons/attackBonuses';
import { blessingAttackPercent, weaponBlessings } from '@/features/weapons/weaponBlessings';
import { WEAPON_REFERENCE_PANEL_RATE } from '@/features/weapons/weaponPanel';
import styles from './weaponPanelView.module.css';

export default function WeaponBlessingPreview({
  weaponId,
  rawTotal,
  hasEnchantment,
}: {
  weaponId: number;
  rawTotal: number;
  hasEnchantment: boolean;
}) {
  const [count, setCount] = useState(0);
  const blessing = weaponBlessings.find((entry) => entry.weaponId === weaponId);
  if (!blessing) return null;

  const steps = '每层攻击加成' in blessing ? blessing.每层攻击加成 : undefined;
  const percent = steps && blessingAttackPercent(steps, count);
  return (
    <div className={styles.skillPreview}>
      <div className={styles.weaponTitle}>
        <EntryStatusIcon iconId={blessing.statusIconId} framed wielded />
        <strong>{blessing.特效}</strong>
        <Tag color="gold">{blessing.作用}</Tag>
      </div>
      <div className={styles.notes}>
        <p>{renderImpulseText(blessing.描述)}</p>
        {blessing.削韧 !== '-' && <p>削韧　{blessing.削韧}</p>}
      </div>
      {blessing.hits.length > 0 && (
        <>
          <strong>各段适用词条</strong>
          <BlessingHitBonuses hits={blessing.hits} note={blessing.bonusNote} />
          <div className={styles.notes}>{attackBonusHint}展开各段查看参数。</div>
        </>
      )}
      {percent !== undefined && (
        <div className={styles.skillToolbar}>
          <label htmlFor="weapon-blessing-stacks">庇佑层数</label>
          <InputNumber
            id="weapon-blessing-stacks"
            min={0}
            max={100}
            precision={0}
            value={count}
            onChange={(value) => setCount(value ?? 0)}
          />
          <span>攻击力 +{percent}%</span>
          <span>
            叠层后参考面板 <strong>{Math.floor(rawTotal * (1 + percent / 100) * WEAPON_REFERENCE_PANEL_RATE)}</strong>
          </span>
        </div>
      )}
      <div className={styles.notes}>
        <p>
          {hasEnchantment
            ? '可在武器图鉴预览庇佑附魔。开启后，附加攻击力会计入「攻击与防御」和渡夜者对比。'
            : '庇佑效果单独列出，基础试算和渡夜者对比均未计入。'}
        </p>
        <p>
          装备 {weaponId} · 庇佑 {blessing.attachEffectId}
        </p>
      </div>
    </div>
  );
}

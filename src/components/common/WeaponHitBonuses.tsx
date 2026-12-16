import { Tag } from 'antd';
import { matchAttackBonuses } from '@/features/weapons/attackBonuses';
import styles from './WeaponHitBonuses.module.css';

interface BlessingHit {
  name: string;
  attackIds: readonly number[];
  subCategories: readonly number[];
  npc?: boolean;
}

export function HitBonusTags({ subCategories }: { subCategories: readonly number[] }) {
  const matches = matchAttackBonuses(subCategories);
  if (!matches.length) return <span className={styles.note}>未匹配</span>;
  return (
    <span className={styles.tags}>
      {matches.map(({ label, name }) => (
        <Tag key={name} color={label === '近战' ? 'blue' : label === '战技' ? 'purple' : 'cyan'} title={name}>
          {label}
        </Tag>
      ))}
    </span>
  );
}

export function HitBonusDetails({ subCategories }: { subCategories: readonly number[] }) {
  return (
    <div className={styles.note}>
      攻击分类 {subCategories.join(' / ') || '无'}
      {matchAttackBonuses(subCategories).map(({ name, categories, effectId }) => (
        <div key={effectId}>
          {categories.filter((id) => subCategories.includes(id)).join(' / ')}　{name}（{effectId}）
        </div>
      ))}
    </div>
  );
}

export function BlessingHitBonuses({ hits, note }: { hits: readonly BlessingHit[]; note?: string }) {
  return (
    <div className={styles.segments}>
      {hits.map(({ name, attackIds, subCategories, npc }) => (
        <details key={name}>
          <summary>
            {name}
            {npc ? <Tag>待实测</Tag> : <HitBonusTags subCategories={subCategories} />}
          </summary>
          <div className={styles.note}>
            {npc ? 'AtkParam_Npc' : 'AtkParam_Pc'}　{attackIds.join(' / ')}
          </div>
          <HitBonusDetails subCategories={subCategories} />
        </details>
      ))}
      {note && <div className={styles.note}>{note}</div>}
    </div>
  );
}

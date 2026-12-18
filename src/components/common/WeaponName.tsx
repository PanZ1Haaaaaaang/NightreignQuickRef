import { weaponImageOf, weaponReferences } from '@/assets/icons/weapons';
import { blessingOf } from '@/features/weapons/blessingReferences';
import EntryStatusIcon from './EntryStatusIcon';
import GameIcon from './GameIcon';
import styles from './WeaponName.module.css';

interface WeaponNameProps {
  name: string;
  label?: string;
  showIcon?: boolean;
  blessing?: boolean;
  link?: boolean;
}

export default function WeaponName({ name, label = name, showIcon = true, blessing, link = true }: WeaponNameProps) {
  const weapon = weaponReferences[name];
  if (!weapon) return label;

  const effect = blessing ? blessingOf(name) : undefined;
  const content = (
    <>
      {showIcon && <GameIcon src={weaponImageOf(weapon.iconId)} size={22} loading="lazy" />}
      {effect && <EntryStatusIcon iconId={effect.iconId} framed wielded />}
      <span>{label}</span>
    </>
  );
  if (!link || !weapon.familyId) return <span className={styles.name}>{content}</span>;

  return (
    <a
      className={styles.name}
      href={`?page=weapon-panel&section=weapon-catalog&weapon=${weapon.familyId}`}
      title={`${effect ? effect.name + ' · ' : ''}查看「${name}」武器图鉴`}
    >
      {content}
    </a>
  );
}

import { weaponImageOf, weaponReferences } from '@/assets/icons/weapons';
import GameIcon from './GameIcon';
import styles from './WeaponName.module.css';

interface WeaponNameProps {
  name: string;
  label?: string;
  showIcon?: boolean;
  link?: boolean;
}

export default function WeaponName({ name, label = name, showIcon = true, link = true }: WeaponNameProps) {
  const weapon = weaponReferences[name];
  if (!weapon) return label;

  const content = (
    <>
      {showIcon && <GameIcon src={weaponImageOf(weapon.iconId)} size={22} loading="lazy" />}
      <span>{label}</span>
    </>
  );
  if (!link || !weapon.familyId) return <span className={styles.name}>{content}</span>;

  return (
    <a
      className={styles.name}
      href={`?page=weapon-panel&section=weapon-catalog&weapon=${weapon.familyId}`}
      title={`查看「${name}」武器图鉴`}
    >
      {content}
    </a>
  );
}

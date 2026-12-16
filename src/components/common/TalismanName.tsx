import { talismanImageOf } from '@/assets/icons/talismans';
import GameIcon from './GameIcon';
import styles from './TalismanName.module.css';

const TalismanName = ({ name, label = name }: { name: string; label?: string }) => {
  const src = talismanImageOf(name);
  if (!src) return label;

  return (
    <span className={styles.name}>
      <GameIcon src={src} size={22} loading="lazy" />
      <span className={styles.label}>{label}</span>
    </span>
  );
};

export default TalismanName;

import GameIcon from './GameIcon';
import styles from './TalismanName.module.css';

const TALISMAN_IMAGES = import.meta.glob<string>('/src/assets/Talismans/*.webp', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

const TalismanName = ({ name, label = name }: { name: string; label?: string }) => {
  const src = TALISMAN_IMAGES[`/src/assets/Talismans/${name}.webp`];
  if (!src) return label;

  return (
    <span className={styles.name}>
      <GameIcon src={src} size={22} loading="lazy" />
      <span className={styles.label}>{label}</span>
    </span>
  );
};

export default TalismanName;

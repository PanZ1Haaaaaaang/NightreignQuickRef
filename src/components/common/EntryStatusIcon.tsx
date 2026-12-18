import { entryStatusIconOf } from '@/assets/icons/entryStatus';
import heldFrame from '@/assets/icons/in-game-entries/m40100.webp?url&no-inline';
import inactiveFrame from '@/assets/icons/in-game-entries/m40101.webp?url&no-inline';
import GameIcon, { type GameIconProps } from './GameIcon';
import styles from './EntryStatusIcon.module.css';

type EntryStatusIconProps = Pick<GameIconProps, 'size' | 'className' | 'framed'> & {
  iconId?: number;
  /** 仅握持限定词条传入预览状态，其余词条沿用原有外框。 */
  wielded?: boolean;
};

const EntryStatusIcon = ({ iconId, size = 20, wielded, ...props }: EntryStatusIconProps) => {
  const src = iconId === undefined ? undefined : entryStatusIconOf(iconId);
  if (!src) return null;
  if (wielded === undefined) return <GameIcon src={src} size={size} {...props} loading="lazy" />;

  const description = wielded ? '仅握持时生效（已握持）' : '仅握持时生效（未握持）';
  return (
    <span className={styles.wielding} title={description}>
      <GameIcon src={src} size={size} {...props} loading="lazy" />
      <img
        className={wielded ? `${styles.handFrame} ${styles.active}` : styles.handFrame}
        src={wielded ? heldFrame : inactiveFrame}
        alt={description}
        loading="lazy"
        decoding="async"
      />
    </span>
  );
};

export default EntryStatusIcon;

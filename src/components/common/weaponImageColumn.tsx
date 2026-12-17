import { weaponImageOf, weaponReferences } from '@/assets/icons/weapons';
import GameIcon from './GameIcon';
import styles from './weaponImageColumn.module.css';

export const weaponImageColumn = {
  title: '图片',
  key: 'image',
  width: 72,
  align: 'center' as const,
  render: (names: string) =>
    names.split('\n').map((name) => {
      const iconId = weaponReferences[name]?.iconId;
      const src = iconId && weaponImageOf(iconId);
      return src ? (
        <GameIcon key={name} className={styles.weaponImage} src={src} alt={name} size={40} loading="lazy" />
      ) : (
        '—'
      );
    }),
};

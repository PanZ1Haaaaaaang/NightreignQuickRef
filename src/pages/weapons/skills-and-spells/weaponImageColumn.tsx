import { weaponImageOf } from '@/assets/icons/weapons';
import GameIcon from '@/components/common/GameIcon';
import styles from './weaponSkillMagicView.module.css';

const iconIds = __WEAPON_ICON_IDS__;

export const weaponImageColumn = {
  title: '图片',
  key: 'image',
  width: 72,
  align: 'center' as const,
  render: (names: string) =>
    names.split('\n').map((name) => {
      const iconId = iconIds[name];
      const src = iconId && weaponImageOf(iconId);
      return src ? (
        <GameIcon key={name} className={styles.weaponImage} src={src} alt={name} size={40} loading="lazy" />
      ) : (
        '—'
      );
    }),
};

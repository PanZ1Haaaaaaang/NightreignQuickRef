import type { ReactNode } from 'react';
import GameIcon from './GameIcon';
import styles from './goodsLabel.module.css';

const GOODS_IMAGES = import.meta.glob<string>('../../assets/Goods/*.png', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

interface GoodsLabelProps {
  image?: string;
  children: ReactNode;
  showPlaceholder?: boolean;
}

const GoodsLabel = ({ image, children, showPlaceholder }: GoodsLabelProps) => {
  const src = image ? GOODS_IMAGES[`../../assets/Goods/${image}.png`] : undefined;
  if (!src && !showPlaceholder) return children;

  return (
    <span className={styles.label}>
      <span className={styles.thumbnail} aria-hidden>
        {src ? <GameIcon src={src} loading="lazy" /> : <span className={styles.placeholder}>图</span>}
      </span>
      {children}
    </span>
  );
};

export default GoodsLabel;

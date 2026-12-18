import type { ReactNode } from 'react';
import GameIcon from './GameIcon';
import styles from './goodsLabel.module.css';

const goodsImagesByName = __GOODS_IMAGES_BY_NAME__;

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
  const key = image ?? (typeof children === 'string' ? goodsImagesByName[children.normalize('NFKC')] : undefined);
  const src = key ? GOODS_IMAGES[`../../assets/Goods/${key}.png`] : undefined;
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

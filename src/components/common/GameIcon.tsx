import styles from './GameIcon.module.css';

export interface GameIconProps {
  size?: number;
  className?: string;
  alt?: string;
  loading?: 'eager' | 'lazy';
  framed?: boolean;
}

const GameIcon = ({ src, size = 18, className, alt = '', loading, framed }: GameIconProps & { src?: string }) =>
  src ? (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={framed ? [styles.framed, className].filter(Boolean).join(' ') : className}
      loading={loading}
      decoding={loading === 'lazy' ? 'async' : undefined}
      style={{ objectFit: 'contain', flexShrink: 0 }}
    />
  ) : null;

export default GameIcon;

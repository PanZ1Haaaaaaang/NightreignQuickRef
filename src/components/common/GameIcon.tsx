export interface GameIconProps {
  size?: number;
  className?: string;
  alt?: string;
  loading?: 'eager' | 'lazy';
}

const GameIcon = ({ src, size = 18, className, alt = '', loading }: GameIconProps & { src?: string }) =>
  src ? (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={className}
      loading={loading}
      decoding={loading === 'lazy' ? 'async' : undefined}
      style={{ objectFit: 'contain', flexShrink: 0 }}
    />
  ) : null;

export default GameIcon;

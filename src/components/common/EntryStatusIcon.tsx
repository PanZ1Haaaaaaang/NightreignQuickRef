import { entryStatusIconOf } from '@/assets/icons/entryStatus';
import GameIcon, { type GameIconProps } from './GameIcon';

type EntryStatusIconProps = Pick<GameIconProps, 'size' | 'className'> & { iconId?: number };

const EntryStatusIcon = ({ iconId, size = 20, className }: EntryStatusIconProps) => (
  <GameIcon
    src={iconId === undefined ? undefined : entryStatusIconOf(iconId)}
    size={size}
    className={className}
    loading="lazy"
  />
);

export default EntryStatusIcon;

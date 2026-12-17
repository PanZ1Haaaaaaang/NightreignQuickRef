import { entryStatusIconOf } from '@/assets/icons/entryStatus';
import GameIcon, { type GameIconProps } from './GameIcon';

type EntryStatusIconProps = Pick<GameIconProps, 'size' | 'className' | 'framed'> & { iconId?: number };

const EntryStatusIcon = ({ iconId, size = 20, ...props }: EntryStatusIconProps) => (
  <GameIcon src={iconId === undefined ? undefined : entryStatusIconOf(iconId)} size={size} {...props} loading="lazy" />
);

export default EntryStatusIcon;

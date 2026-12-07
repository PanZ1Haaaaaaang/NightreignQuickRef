import { entryStatusIconOf } from '@/assets/icons/entryStatus';
import GameIcon from './GameIcon';

const EntryStatusIcon = ({ iconId, size = 20 }: { iconId?: number; size?: number }) => (
  <GameIcon src={iconId === undefined ? undefined : entryStatusIconOf(iconId)} size={size} loading="lazy" />
);

export default EntryStatusIcon;

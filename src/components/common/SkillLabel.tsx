import type { ReactNode } from 'react';
import { skillIconOf } from '@/assets/icons/skillIcons';
import GameIcon from './GameIcon';
import styles from './SkillLabel.module.css';

interface SkillLabelProps {
  paramId?: number;
  size?: number;
  children: ReactNode;
}

export default function SkillLabel({ paramId, size = 24, children }: SkillLabelProps) {
  const src = paramId === undefined ? undefined : skillIconOf(paramId);
  if (!src) return children;

  return (
    <span className={styles.label}>
      <GameIcon src={src} size={size} loading="lazy" framed />
      <span>{children}</span>
    </span>
  );
}

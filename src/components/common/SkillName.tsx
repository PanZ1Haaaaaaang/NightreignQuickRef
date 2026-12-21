import { mixedMagicIconOf } from '@/assets/icons/mixedMagic';
import { spellIdOf, weaponArtIdOf } from '@/assets/icons/skillIcons';
import GameIcon from './GameIcon';
import SkillLabel from './SkillLabel';
import styles from './SkillLabel.module.css';

// 资料表保留原文用于展示和搜索，仅在匹配图标时对齐参数表译名。
const artAliases: Readonly<Record<string, string>> = {
  盾牌突进冲击: '突进冲击',
  霜冻踏地: '冻霜踏地',
  准备架势: '准备架式',
  红狮子火: '红狮子火焰',
  猎犬步伐: '猎犬步法',
  夜与火的架势: '夜与火的架式',
  泼洒岩浆: '泼洒熔岩',
};

const spellAliases: Readonly<Record<string, string>> = {
  拉妮的暗月: '菈妮的暗月',
  普拉顿桑克斯的调亡: '普拉顿桑克斯的凋亡',
  兰斯桑克斯的刀: '兰斯桑克斯的剃刀',
  感受巨人火焰: '感受巨人火焰吧',
  进发灵火: '迸发灵火',
};

interface NameProps {
  name: string;
  label?: string;
}

export function WeaponArtName({ name, weapon, label = name }: NameProps & { weapon?: string }) {
  return (
    <SkillLabel paramId={weaponArtIdOf(artAliases[name] ?? name, weapon)} size={20}>
      {label}
    </SkillLabel>
  );
}

export function SpellName({ name, label = name }: NameProps) {
  const spell = name.replaceAll(',', '，').replaceAll('!', '！');
  return (
    <SkillLabel paramId={spellIdOf(spellAliases[spell] ?? spell)} size={20}>
      {label}
    </SkillLabel>
  );
}

export function MixedMagicName({ name, mark, size = 20 }: { name: string; mark?: string; size?: number }) {
  const elements =
    mark ??
    name
      .split(/[-（）]/)[1]
      ?.replace(/^[三3]/, '')
      .replace(/[+\s]/g, '')
      .replace('雷火', '火雷');
  const src = elements && mixedMagicIconOf(elements);
  if (!src) return name;
  return (
    <span className={styles.label}>
      <GameIcon src={src} className={styles.mixedMagic} size={size} loading="lazy" />
      <span>{name}</span>
    </span>
  );
}

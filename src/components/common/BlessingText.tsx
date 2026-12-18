import type { ReactNode } from 'react';
import { escapeRegExp } from 'lodash';
import { blessingOf, blessingReferences } from '@/features/weapons/blessingReferences';
import EntryStatusIcon from './EntryStatusIcon';
import styles from './BlessingText.module.css';

// 只匹配具体庇佑，不把「黑焰庇佑」等祷告当作武器词条。
const mentions = new Map(blessingReferences.map((entry) => [entry.name, entry]));
for (const entry of blessingReferences) mentions.set(`${entry.weapon}·庇佑`, entry);

// 引号跟随庇佑名称一起换行。
const names = [...mentions.keys(), '武器庇佑', '庇佑'].map(escapeRegExp).join('|');
const pattern = new RegExp(`([「“]?(?:${names})[」”]?)`);

interface BlessingTextProps {
  text: string;
  /** 专用战技说明中的「武器庇佑」或「庇佑」按当前武器识别。 */
  weapon?: string | number;
  renderPlain?: (value: string) => ReactNode;
}

export default function BlessingText({ text, weapon, renderPlain = (value) => value }: BlessingTextProps) {
  if (!text?.includes('庇佑')) return renderPlain(text);
  const current = weapon === undefined ? undefined : blessingOf(weapon);
  return text.split(pattern).map((part, index) => {
    if (index % 2 === 0) return renderPlain(part);
    const name = part.replace(/^[「“]|[」”]$/g, '');
    const entry = current?.name === name ? current : (mentions.get(name) ?? current);
    if (!entry) return part;
    return (
      <span key={index} className={styles.mention} title={entry.name}>
        <EntryStatusIcon iconId={entry.iconId} size={16} framed wielded />
        {part}
      </span>
    );
  });
}

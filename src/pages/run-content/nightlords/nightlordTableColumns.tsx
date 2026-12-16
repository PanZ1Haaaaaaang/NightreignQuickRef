import type { ColumnType } from 'antd/es/table';
import { nightlordImageOf } from '@/assets/icons/nightlords';
import GameIcon from '@/components/common/GameIcon';
import type { BossData } from '@/types';
import styles from './nightlordStats.module.css';

export type NightlordMode = keyof BossData['icons'];

// 窄屏优先在称号与名字之间换行。
export const renderNightlordName = (name: string) => {
  const split = name.lastIndexOf('"') + 1;
  return (
    <strong className={styles.bossName}>
      {name.slice(0, split)}
      <span>{name.slice(split)}</span>
    </strong>
  );
};

export const mergeAdjacentCells = (keys: readonly (string | number | undefined)[]) => {
  const rowSpans = keys.map((key, index) => {
    if (!key) return 1;
    if (keys[index - 1] === key) return 0;

    let end = index + 1;
    while (keys[end] === key) {
      end++;
    }
    return end - index;
  });

  return (_: unknown, index?: number) => (index === undefined ? {} : { rowSpan: rowSpans[index] });
};

export const createNightlordImageColumn = <Row extends Pick<BossData, 'icons'>>(
  rows: readonly Row[],
  mode: NightlordMode,
): ColumnType<Row> => ({
  title: '图片',
  key: 'image',
  width: 64,
  align: 'center',
  render: (_, { icons }) => {
    const iconId = icons[mode];
    return iconId && <GameIcon src={nightlordImageOf(iconId)} size={44} className={styles.bossImage} loading="lazy" />;
  },
  onCell: mergeAdjacentCells(rows.map(({ icons }) => icons[mode])),
});

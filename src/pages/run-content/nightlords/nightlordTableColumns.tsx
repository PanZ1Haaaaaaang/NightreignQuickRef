import { Image } from 'antd';
import type { ColumnType } from 'antd/es/table';
import nightOfTheBeast from '@/assets/BossRelics/night-of-the-beast.avif';
import darkNightOfTheBaron from '@/assets/BossRelics/dark-night-of-the-baron.avif';
import nightOfTheWise from '@/assets/BossRelics/night-of-the-wise.avif';
import nightOfTheChampion from '@/assets/BossRelics/night-of-the-champion.avif';
import nightOfTheDemon from '@/assets/BossRelics/night-of-the-demon.avif';
import nightOfTheFathom from '@/assets/BossRelics/night-of-the-fathom.avif';
import nightOfTheMiasma from '@/assets/BossRelics/night-of-the-miasma.avif';
import nightOfTheLord from '@/assets/BossRelics/night-of-the-lord.avif';
import nightOfTheBalancers from '@/assets/BossRelics/the-will-of-the-balancers.avif';
import nightOfTheDreglords from '@/assets/BossRelics/the-night-of-dregs.avif';
import styles from './nightlordStats.module.css';

const bossImageMap: { [key: string]: string } = {
  '"黑夜野兽"格拉狄乌斯': nightOfTheBeast,
  '"黑夜之爵"艾德雷': darkNightOfTheBaron,
  '"黑夜之智"格诺斯塔': nightOfTheWise,
  '"坚盾"弗堤士': nightOfTheWise,
  '"超越之光"亚尼姆斯': nightOfTheWise,
  '"深海黑夜"玛利斯': nightOfTheFathom,
  征兆: nightOfTheFathom,
  '"黑夜雾霾"卡莉果': nightOfTheMiasma,
  '"黑夜王"布德奇冥': nightOfTheLord,
  '"黑夜之魔"利普拉': nightOfTheDemon,
  '"黑夜光骑士"弗格尔': nightOfTheChampion,
  黑夜轮廓: nightOfTheLord,
  '"继承英雄武器的众女孩"哈尔莫妮亚': nightOfTheBalancers,
  个体: nightOfTheBalancers,
  头领: nightOfTheBalancers,
  合体: nightOfTheBalancers,
  反叛的史柴格斯: nightOfTheDreglords,
  冲动的史柴格斯: nightOfTheDreglords,
};

export const mergeAdjacentCells = (keys: readonly (string | undefined)[]) => {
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

export const createNightlordImageColumn = <Row extends { name: string }>(rows: readonly Row[]): ColumnType<Row> => ({
  title: '图片',
  key: 'image',
  width: 42,
  align: 'center',
  render: (_, { name }) => {
    const image = bossImageMap[name];
    return image ? (
      <Image src={image} alt={name} width={40} height={40} className={styles.bossImage} preview={false} />
    ) : null;
  },
  onCell: mergeAdjacentCells(rows.map(({ name }) => bossImageMap[name])),
});

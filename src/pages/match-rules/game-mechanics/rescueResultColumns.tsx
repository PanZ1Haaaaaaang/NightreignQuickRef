import type { TableColumnsType } from 'antd';
import { required, tiers } from './rescue';
import styles from './rescueView.module.css';

interface RescueScore {
  total: number | null;
  direct?: boolean;
  scoreLabel?: string;
  durationSeconds?: number;
}

function count(row: RescueScore, target: number) {
  if (row.direct) return 1;
  const times = required(target, row.total);
  if (times == null) return '—';
  if (row.durationSeconds == null) return times;

  // 温热石按秒生效，只估算一颗在持续时间内能完成的救援。
  return times <= row.durationSeconds ? `约${times}秒` : '—';
}

export function rescueResultColumns<Row extends RescueScore>(
  compact: boolean,
  countTitle = '满量表所需次数',
): TableColumnsType<Row> {
  return [
    {
      title: '救人值',
      key: 'score',
      align: 'center',
      width: compact ? 76 : 94,
      sorter: (a, b) => Number(!!a.direct) - Number(!!b.direct) || (a.total ?? -1) - (b.total ?? -1),
      render: (_, row) => <strong className={styles.score}>{row.scoreLabel ?? row.total ?? '待核实'}</strong>,
    },
    compact
      ? {
          title: '一 / 二 / 三倒',
          key: 'counts',
          align: 'center',
          width: 94,
          render: (_, row) => tiers.map(({ target }) => count(row, target)).join(row.durationSeconds ? '/' : ' / '),
        }
      : {
          title: countTitle,
          children: tiers.map(({ name, target, blocks }) => ({
            key: name,
            title: blocks === 3 ? '三倒+' : name,
            width: 70,
            align: 'center' as const,
            render: (_, row: Row) => count(row, target),
          })),
        },
  ];
}

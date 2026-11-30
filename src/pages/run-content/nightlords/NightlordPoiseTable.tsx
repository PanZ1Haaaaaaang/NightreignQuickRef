import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import poiseData from '@/data/zh-CN/nightlord-poise.json';
import type { BossData } from '@/types';
import styles from './nightlordStats.module.css';

type PoiseForm = (typeof poiseData.forms)[number];

type PoiseTableRow = PoiseForm & {
  name: string;
  effectivePoise: number;
  recoveryDelay: number | null;
  pointsPerSecond: number;
};

interface NightlordPoiseTableProps {
  bosses: BossData[];
  playerCount: number;
  deepNightDepth: number;
}

const formatNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const multiplayerRates: Record<number, number[]> = poiseData.multiplayerDamageAndRecoveryRates;

const columns: ColumnsType<PoiseTableRow> = [
  {
    title: '夜王与形态',
    width: 130,
    render: (_, { name, form }) => (
      <div>
        <strong>{name}</strong>
        <div className={styles.poiseForm}>{form}</div>
      </div>
    ),
  },
  {
    title: '开始回韧',
    width: 82,
    align: 'center',
    dataIndex: 'recoveryDelay',
    render: (value: number | null) => (value === null ? '不自动回韧' : `${formatNumber.format(value)} 秒`),
  },
  {
    title: '回韧速度',
    width: 86,
    align: 'center',
    dataIndex: 'pointsPerSecond',
    render: (value: number) => formatNumber.format(value),
  },
  { title: '基础韧性', dataIndex: 'basePoise', width: 80, align: 'right' },
  {
    title: '等效失衡阈值',
    width: 112,
    align: 'right',
    dataIndex: 'effectivePoise',
    render: (value: number) => formatNumber.format(value),
  },
  { title: '备注', dataIndex: 'notes', width: 290 },
];

const NightlordPoiseTable = ({ bosses, playerCount, deepNightDepth }: NightlordPoiseTableProps) => {
  const isDeepNight = deepNightDepth > 0;
  const depthRate = poiseData.depthDamageRates[deepNightDepth];
  const rows: PoiseTableRow[] = poiseData.forms.map((form) => {
    const bossName = bosses.find(({ id }) => id === form.bossId)?.name ?? '';
    const name = form.bossId >= 14 && form.bossId <= 16 ? '哈尔莫妮亚' : bossName.replace(/^"[^"]*"/, '');
    const multiplayerRate = multiplayerRates[form.multiplayerCorrectionId][playerCount - 1];
    const dlcRate = form.dlcCorrection ? poiseData.dlcDamageRates[isDeepNight ? 'deepNight' : 'standard'] : 1;
    const phaseRate =
      (isDeepNight ? (form.deepNightPhaseDamageRate ?? form.phaseDamageRate) : form.phaseDamageRate) ?? 1;

    return {
      ...form,
      name,
      effectivePoise: form.basePoise / (multiplayerRate * depthRate * dlcRate * phaseRate),
      recoveryDelay: form.recoveryRate === 0 ? null : 5 * (1 + form.recoveryTimeCorrection),
      pointsPerSecond: 45 * form.recoveryRate * (form.recoveryEffectRate ?? 0.2) * multiplayerRate,
    };
  });

  return (
    <section className={styles.poiseSection} aria-labelledby="nightlord-poise-heading">
      <h3 id="nightlord-poise-heading">夜王韧性与回韧</h3>
      <p>回韧从最后一次受到削韧开始计时。速度以点/秒计，随人数变化。回韧等待时间与人数无关。</p>
      <p>
        当前为 {playerCount} 人{isDeepNight && ` · 深夜深度 ${deepNightDepth}`}
        。等效失衡阈值按所列形态计算，表示回韧前从满韧性打到失衡所需的削韧量。弱点加成、招式的打断韧性和临时削韧免疫另算。
      </p>
      <Table
        columns={columns}
        dataSource={rows}
        rowKey={({ bossId, form }) => `${bossId}-${form}`}
        scroll={{ x: 780 }}
        pagination={false}
        size="small"
        bordered
      />
      <dl className={styles.poiseNotes}>
        {poiseData.notes.map(({ title, description }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export default NightlordPoiseTable;

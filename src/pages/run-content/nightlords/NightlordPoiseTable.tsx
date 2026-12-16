import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dragonHeart from './dragon-heart.webp';
import { damageTypeOf } from '@/assets/icons/damage';
import { statusTypeOf } from '@/assets/icons/status';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import GameIcon from '@/components/common/GameIcon';
import StatusIcon from '@/components/common/StatusIcon';
import poiseData from '@/data/zh-CN/nightlord-poise.json';
import type { BossData } from '@/types';
import styles from './nightlordStats.module.css';
import {
  createNightlordImageColumn,
  mergeAdjacentCells,
  renderNightlordName,
  type NightlordMode,
} from './nightlordTableColumns';

type PoiseForm = (typeof poiseData.forms)[number];

type PoiseTableRow = Pick<BossData, 'name' | 'icons'> &
  Pick<PoiseForm, 'bossId' | 'basePoise' | 'notes'> & {
    form: string;
    effectivePoise: number;
    recoveryDelay: number | null;
    pointsPerSecond: number;
    poiseBonuses: Record<string, number>;
  };

interface NightlordPoiseTableProps {
  bosses: readonly BossData[];
  mode: NightlordMode;
  playerCount: number;
  deepNightDepth: number;
}

const formatNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const multiplayerRates: Record<number, number[]> = poiseData.multiplayerDamageAndRecoveryRates;
const poiseBonusesByBoss: Partial<Record<number, Record<string, number>>> = poiseData.poiseBonusesByBoss;
const bossNameIds: Partial<Record<number, number>> = { 7: 6, 14: 13, 15: 13, 16: 13 };

const columns: ColumnsType<PoiseTableRow> = [
  { title: '形态', dataIndex: 'form', width: 160, align: 'center' },
  { title: '基础韧性', dataIndex: 'basePoise', width: 82, align: 'center' },
  {
    title: '等效失衡阈值',
    dataIndex: 'effectivePoise',
    width: 106,
    align: 'center',
    render: (value: number) => formatNumber.format(value),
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
  {
    title: '备注',
    width: 300,
    render: (_, { notes, poiseBonuses }) => {
      const bonuses = Object.entries(poiseBonuses);
      return (
        <>
          {bonuses.length > 0 && (
            <div className={styles.poiseBonuses}>
              {bonuses.map(([label, multiplier]) => {
                const damageType = damageTypeOf(label);
                const status = statusTypeOf(label);
                return (
                  <span key={label}>
                    {label === '对龙特攻' && <GameIcon src={dragonHeart} size={16} />}
                    {damageType && <DamageTypeIcon type={damageType} size={16} />}
                    {status && <StatusIcon status={status} size={16} />}
                    {label} ×{multiplier}
                  </span>
                );
              })}
            </div>
          )}
          {notes && <div>{notes}</div>}
        </>
      );
    },
  },
];

const NightlordPoiseTable = ({ bosses, mode, playerCount, deepNightDepth }: NightlordPoiseTableProps) => {
  const isDeepNight = deepNightDepth > 0;
  const depthRate = poiseData.depthDamageRates[deepNightDepth];
  const rows = poiseData.forms.flatMap<PoiseTableRow>((form) => {
    const label = form.form[mode];
    if (!label) return [];
    const nameId = bossNameIds[form.bossId] ?? form.bossId;
    const boss = bosses.find(({ id }) => id === nameId);
    if (!boss) return [];
    const multiplayerRate = multiplayerRates[form.multiplayerCorrectionId][playerCount - 1];
    const dlcRate = form.dlcCorrection ? poiseData.dlcDamageRates[isDeepNight ? 'deepNight' : 'standard'] : 1;
    const phaseRate =
      (isDeepNight ? (form.deepNightPhaseDamageRate ?? form.phaseDamageRate) : form.phaseDamageRate) ?? 1;

    return {
      bossId: form.bossId,
      form: label,
      basePoise: form.basePoise,
      notes: form.notes,
      name: boss.name,
      icons: boss.icons,
      effectivePoise: form.basePoise / (multiplayerRate * depthRate * dlcRate * phaseRate),
      recoveryDelay: form.recoveryRate === 0 ? null : 5 * (1 + form.recoveryTimeCorrection),
      pointsPerSecond: 45 * form.recoveryRate * (form.recoveryEffectRate ?? 0.2) * multiplayerRate,
      poiseBonuses: poiseBonusesByBoss[form.bossId] ?? {},
    };
  });

  const tableColumns: ColumnsType<PoiseTableRow> = [
    createNightlordImageColumn(rows, mode),
    {
      title: 'Boss名称',
      dataIndex: 'name',
      width: 150,
      align: 'center',
      fixed: 'left',
      render: renderNightlordName,
      onCell: mergeAdjacentCells(rows.map(({ name }) => name)),
    },
    ...columns,
  ];

  const footer = () => (
    <div className="footer-text">
      <div>◦ 回韧从最后一次受到削韧开始计时。速度以点/秒计，随人数变化。回韧等待时间与人数无关。</div>
      <div>
        ◦ 当前为{mode === 'everdark' ? '永夜王' : '普通夜王'} · {playerCount} 人
        {isDeepNight && ` · 深夜深度 ${deepNightDepth}`}
        。等效失衡阈值按所列形态计算，表示回韧前从满韧性打到失衡所需的削韧量。弱点加成、招式的打断韧性和临时削韧免疫另算。
      </div>
      <div>
        ◦ 备注中的属性倍率作用于普通韧性，每次命中额外最多 +4 点削韧。招式自带的打断韧性使用备注所列的独立倍率和上限。
      </div>
      {poiseData.notes
        .filter((note) => !note.mode || note.mode === mode)
        .map(({ title, description }) => (
          <div key={title}>
            ◦ <strong>{title}</strong> {description}
          </div>
        ))}
    </div>
  );

  return (
    <section className={styles.poiseSection} aria-labelledby="nightlord-poise-heading">
      <h3 id="nightlord-poise-heading">夜王韧性与回韧</h3>
      <Table
        columns={tableColumns}
        dataSource={rows}
        rowKey={({ bossId, form }) => `${bossId}-${form}`}
        scroll={{ x: 1020 }}
        pagination={false}
        size="small"
        bordered
        footer={footer}
      />
    </section>
  );
};

export default NightlordPoiseTable;

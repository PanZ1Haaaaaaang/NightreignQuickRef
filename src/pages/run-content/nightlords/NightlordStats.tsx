import { useState } from 'react';
import { Radio, Segmented, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import StatusIcon from '@/components/common/StatusIcon';
import { getAbsorptionClass, getResistanceClass } from '@/components/common/combatTablePresentation';
import tableStyles from '@/components/common/combatTable.module.css';
import bossData from '@/data/zh-CN/nightlords.json';
import type { BossData } from '@/types';
import NightlordPoiseTable from './NightlordPoiseTable';
import styles from './nightlordStats.module.css';
import { createNightlordImageColumn, renderNightlordName, type NightlordMode } from './nightlordTableColumns';

const bosses: BossData[] = bossData;
const resistanceMultipliers = [1, 2.67, 4];

const NightlordStats = () => {
  const [mode, setMode] = useState<NightlordMode>('normal');
  const [playerCount, setPlayerCount] = useState(1);
  const [deepNightDepth, setDeepNightDepth] = useState(0);

  const isEverdark = mode === 'everdark';
  const healthKey = isEverdark ? 'nightreignHealth' : 'baseHealth';
  const nightlordRows = bosses.filter((boss) => boss[healthKey] !== '-');
  const imageColumn = createNightlordImageColumn(nightlordRows, mode);

  const calculateResistance = (baseResistance: number | string): number | string => {
    if (typeof baseResistance === 'string') return baseResistance;
    return Math.round(baseResistance * resistanceMultipliers[playerCount - 1]);
  };

  const renderHealth = (health: BossData[typeof healthKey], record: BossData) => {
    if (typeof health !== 'number') return health;
    const multiplier = isEverdark ? record.nightreignHealthMultiplier : record.baseHealthMultiplier;
    const factors = Array.isArray(multiplier) ? multiplier : typeof multiplier === 'number' ? [multiplier] : [];
    const playerRates = isEverdark ? record.nightreignPlayerMultipliers : record.basePlayerMultipliers;
    const players = playerRates?.[playerCount - 1] ?? playerCount;
    const scale = factors.reduce((a, b) => a * b, 1) * (record.dlcMultiplier ?? 1);
    const depthScale = deepNightDepth
      ? (record.deepNightHealthMultipliers?.[deepNightDepth - 1] ?? 1) * (record.deepNightDlcMultiplier ?? 1)
      : 1;

    return (
      <span className={isEverdark ? styles.healthNightreign : styles.healthBase}>
        {Math.round(health * 3.54 * players * scale * depthScale).toLocaleString()}
        {factors.some((factor) => factor !== 1) && ` (×${factors.join('×')})`}
      </span>
    );
  };

  const defaultFooter = () => (
    <div className="footer-text">
      <div>◦ 血量已计入人数、所选深度和括号内的形态倍率。</div>
      <div>
        ◦ DLC 夜王血量额外 ×1.25{deepNightDepth > 0 && '，深夜模式再 ×0.8'}
        {isEverdark && '（合体安定者除外）'}。
      </div>
      {isEverdark ? (
        <>
          <div>◦ 永夜安定者的个体血量按单人、双人、三人分别乘 1 / 1.35 / 1.7，合体血量分别乘 1 / 1.75 / 2.5。</div>
          <div>◦ 永夜安定者个体每次被击杀后永久获得一层强化，每层属性攻击力 +7%，韧性攻击 +5%。</div>
        </>
      ) : (
        <>
          <div>◦ 安定者头领的攻击力 +5%，韧性攻击 +15%。</div>
          <div>
            ◦
            冲动的史柴格斯一行列出二阶段强化生效后的受伤倍率。以反叛的史柴格斯为基准，普通、斩击、打击、突刺、魔力、雷电
            ×0.95，火焰 ×0.91，神圣 ×0.92。
          </div>
        </>
      )}
    </div>
  );

  const resistanceFooter = () => (
    <div className="footer-text">
      <div>◦ 抗性（异常耐受上限）按基础抗性乘以人数倍率计算，单人 100%、双人 267%、三人 400%。</div>
      {!isEverdark && (
        <div>
          ◦ 冲动的史柴格斯在二阶段强化生效后，出血、冻伤和睡眠的基础阈值分别变为一阶段的 2.15、2.15 和 3.96
          倍，结果舍去小数。单人首次触发阈值分别为 541、541 和 997。
        </div>
      )}
    </div>
  );

  // 血量与受伤倍率
  const leftColumns: ColumnsType<BossData> = [
    imageColumn,
    {
      title: 'Boss名称',
      dataIndex: 'name',
      key: 'name',
      width: 124,
      align: 'center',
      fixed: 'left',
      render: renderNightlordName,
    },
    {
      title: (
        <>
          {isEverdark ? '永夜王' : '普通夜王'}血量
          <br />
          {playerCount}人{deepNightDepth > 0 && ` · 深度${deepNightDepth}`}
        </>
      ),
      dataIndex: healthKey,
      key: 'health',
      width: 114,
      align: 'center',
      render: renderHealth,
    },
    {
      title: '攻击类别',
      children: [
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="standard" />
              <span>普通</span>
            </div>
          ),
          dataIndex: 'normalAbsorption',
          key: 'normalAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="strike" />
              <span>打击</span>
            </div>
          ),
          dataIndex: 'strikeAbsorption',
          key: 'strikeAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="slash" />
              <span>斩击</span>
            </div>
          ),
          dataIndex: 'slashAbsorption',
          key: 'slashAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="pierce" />
              <span>突刺</span>
            </div>
          ),
          dataIndex: 'pierceAbsorption',
          key: 'pierceAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
      ],
    },
    {
      title: '属性类别',
      children: [
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="magic" />
              <span>魔力</span>
            </div>
          ),
          dataIndex: 'magicAbsorption',
          key: 'magicAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="fire" />
              <span>火焰</span>
            </div>
          ),
          dataIndex: 'fireAbsorption',
          key: 'fireAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="lightning" />
              <span>雷电</span>
            </div>
          ),
          dataIndex: 'lightningAbsorption',
          key: 'lightningAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
        {
          title: (
            <div className={tableStyles.damageTypeContainer}>
              <DamageTypeIcon type="holy" />
              <span>神圣</span>
            </div>
          ),
          dataIndex: 'holyAbsorption',
          key: 'holyAbsorption',
          width: 60,
          align: 'center',
          render: (value) => (
            <span className={`${tableStyles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>
          ),
        },
      ],
    },
  ];

  // 异常抗性
  const rightColumns: ColumnsType<BossData> = [
    imageColumn,
    {
      title: 'Boss名称',
      dataIndex: 'name',
      key: 'name',
      width: 124,
      align: 'center',
      fixed: 'left',
      render: renderNightlordName,
    },
    {
      title: `抗性 (${playerCount}人)`,
      children: [
        {
          title: (
            <div className={tableStyles.resistanceTypeContainer}>
              <StatusIcon status="poison" />
              <span>中毒</span>
            </div>
          ),
          dataIndex: 'poisonResistance',
          key: 'poisonResistance',
          width: 60,
          align: 'center',
          render: (value) => {
            const calculatedValue = calculateResistance(value);
            const originalClass = getResistanceClass(value); // 基于原始数值确定颜色
            return <span className={`${tableStyles.resistanceValue} ${originalClass}`}>{calculatedValue}</span>;
          },
        },
        {
          title: (
            <div className={tableStyles.resistanceTypeContainer}>
              <StatusIcon status="scarletRot" />
              <span>腐败</span>
            </div>
          ),
          dataIndex: 'scarletRotResistance',
          key: 'scarletRotResistance',
          width: 60,
          align: 'center',
          render: (value) => {
            const calculatedValue = calculateResistance(value);
            const originalClass = getResistanceClass(value); // 基于原始数值确定颜色
            return <span className={`${tableStyles.resistanceValue} ${originalClass}`}>{calculatedValue}</span>;
          },
        },
        {
          title: (
            <div className={tableStyles.resistanceTypeContainer}>
              <StatusIcon status="bleed" />
              <span>出血</span>
            </div>
          ),
          dataIndex: 'bleedResistance',
          key: 'bleedResistance',
          width: 60,
          align: 'center',
          render: (value) => {
            const calculatedValue = calculateResistance(value);
            const originalClass = getResistanceClass(value); // 基于原始数值确定颜色
            return <span className={`${tableStyles.resistanceValue} ${originalClass}`}>{calculatedValue}</span>;
          },
        },
        {
          title: (
            <div className={tableStyles.resistanceTypeContainer}>
              <StatusIcon status="frostbite" />
              <span>冻伤</span>
            </div>
          ),
          dataIndex: 'frostResistance',
          key: 'frostResistance',
          width: 60,
          align: 'center',
          render: (value) => {
            const calculatedValue = calculateResistance(value);
            const originalClass = getResistanceClass(value); // 基于原始数值确定颜色
            return <span className={`${tableStyles.resistanceValue} ${originalClass}`}>{calculatedValue}</span>;
          },
        },
        {
          title: (
            <div className={tableStyles.resistanceTypeContainer}>
              <StatusIcon status="sleep" />
              <span>睡眠</span>
            </div>
          ),
          dataIndex: 'sleepResistance',
          key: 'sleepResistance',
          width: 60,
          align: 'center',
          render: (value) => {
            const calculatedValue = calculateResistance(value);
            const originalClass = getResistanceClass(value); // 基于原始数值确定颜色
            return <span className={`${tableStyles.resistanceValue} ${originalClass}`}>{calculatedValue}</span>;
          },
        },
        {
          title: (
            <div className={tableStyles.resistanceTypeContainer}>
              <StatusIcon status="madness" />
              <span>发狂</span>
            </div>
          ),
          dataIndex: 'madnessResistance',
          key: 'madnessResistance',
          width: 60,
          align: 'center',
          render: (value) => {
            const calculatedValue = calculateResistance(value);
            const originalClass = getResistanceClass(value); // 基于原始数值确定颜色
            return <span className={`${tableStyles.resistanceValue} ${originalClass}`}>{calculatedValue}</span>;
          },
        },
      ],
    },
  ];

  return (
    <div id="night-king-basic" className={styles.stats}>
      <div className={styles.controls}>
        <div className={styles.control}>
          <span>夜王形态</span>
          <Segmented<NightlordMode>
            aria-label="夜王形态"
            tabIndex={-1}
            value={mode}
            onChange={setMode}
            options={[
              { label: '普通', value: 'normal' },
              { label: '永夜', value: 'everdark' },
            ]}
          />
        </div>
        <div className={styles.control}>
          <span>玩家人数</span>
          <Radio.Group aria-label="玩家人数" value={playerCount} onChange={(e) => setPlayerCount(e.target.value)}>
            <Radio.Button value={1}>单人</Radio.Button>
            <Radio.Button value={2}>双人</Radio.Button>
            <Radio.Button value={3}>三人</Radio.Button>
          </Radio.Group>
        </div>
        <div className={styles.control}>
          <span>深夜深度</span>
          <Segmented<number>
            className={styles.depth}
            aria-label="深夜深度"
            tabIndex={-1}
            value={deepNightDepth}
            onChange={setDeepNightDepth}
            options={[
              { label: '常规', value: 0 },
              { label: '深度1', value: 1 },
              { label: '深度2', value: 2 },
              { label: '深度3', value: 3 },
              { label: '深度4', value: 4 },
              { label: '深度5', value: 5 },
            ]}
          />
        </div>
      </div>
      {isEverdark && deepNightDepth === 1 && (
        <p className={styles.depthHint}>深度 1 的永夜王抽选权重为 0，以下数值仅供对比。</p>
      )}
      <Table
        columns={leftColumns}
        dataSource={nightlordRows}
        rowKey="id"
        scroll={{ x: 800 }}
        pagination={false}
        size="small"
        bordered
        footer={defaultFooter}
        style={{ marginBottom: '24px' }}
      />
      <Table
        columns={rightColumns}
        dataSource={nightlordRows}
        rowKey="id"
        scroll={{ x: 600 }}
        pagination={false}
        size="small"
        bordered
        footer={resistanceFooter}
      />
      <NightlordPoiseTable
        mode={mode}
        bosses={nightlordRows}
        playerCount={playerCount}
        deepNightDepth={deepNightDepth}
      />
    </div>
  );
};

export default NightlordStats;

import { useState } from 'react';
import { CloudOutlined, LockOutlined, WarningOutlined } from '@ant-design/icons';
import { Collapse, Progress, Segmented, Steps, Table } from 'antd';
import styles from './gameMechanicsView.module.css';

type MatchDay = 1 | 2 | 3;

interface MatchStage {
  key: string;
  label: string;
  time?: string;
  circleStep?: number;
  rainDamage?: string;
}

const firstShrinkRainDamage = '最大生命值 × 2% + 15';
const secondShrinkRainDamage = '最大生命值 × 2% + 30';
const afterBossRainDamage = `（${secondShrinkRainDamage}）× 2.5`;

const shrinkStages: MatchStage[] = [
  { key: 'start', label: '当天开始', time: '0:00', circleStep: 0 },
  { key: 'first-start', label: '第一次缩圈开始', time: '4:30', circleStep: 1, rainDamage: firstShrinkRainDamage },
  { key: 'first-end', label: '第一次缩圈结束', time: '7:30', circleStep: 2, rainDamage: firstShrinkRainDamage },
  { key: 'second-start', label: '第二次缩圈开始', time: '11:00', circleStep: 3, rainDamage: secondShrinkRainDamage },
  { key: 'second-end', label: '第二次缩圈结束', time: '14:00', circleStep: 4, rainDamage: secondShrinkRainDamage },
];
const afterSecondNightBoss = {
  key: 'after-boss',
  label: '守夜 Boss 击败后',
  circleStep: 4,
  rainDamage: afterBossRainDamage,
};
const stagesByDay: Record<MatchDay, MatchStage[]> = {
  1: shrinkStages,
  2: [...shrinkStages, afterSecondNightBoss],
  3: [{ key: 'nightlord', label: '与夜王交战' }],
};
const dayOptions: { label: string; value: MatchDay }[] = [
  { label: '第一天', value: 1 },
  { label: '第二天', value: 2 },
  { label: '第三天', value: 3 },
];

const rainRows = [
  { day: 1, label: '第一天 · 第一次缩圈开始', damage: firstShrinkRainDamage },
  { day: 1, label: '第一天 · 第二次缩圈开始', damage: secondShrinkRainDamage },
  { day: 2, label: '第二天 · 第一次缩圈开始', damage: firstShrinkRainDamage },
  { day: 2, label: '第二天 · 第二次缩圈开始', damage: secondShrinkRainDamage },
  { day: 2, label: '第二夜最后一个守夜 Boss 击败约 4 秒后', damage: afterBossRainDamage },
];

// common_func 90045004 selects 99150, 99152 or 99153 when the Evergaol is opened.
const jailRows = {
  firstDay: { label: '第一天', hp: 55, attack: 53 },
  secondDayEarly: { label: '第二天 · 第一次缩圈结束前', hp: 75, attack: 80 },
  secondDayLate: { label: '第二天 · 第一次缩圈结束后', hp: 100, attack: 100 },
};

type JailScaling = (typeof jailRows)[keyof typeof jailRows];

function JailBossStats({ scaling }: { scaling: JailScaling }) {
  return (
    <div className={styles.jailStats}>
      {[
        { label: '血量', percent: scaling.hp, color: 'var(--ant-red-7, #cf1322)' },
        { label: '攻击力', percent: scaling.attack, color: 'var(--ant-green-7, #3f8600)' },
      ].map(({ label, percent, color }) => (
        <div key={label} className={styles.jailStat}>
          <span>{label}</span>
          <Progress
            aria-label={`Boss ${label}倍率`}
            status="normal"
            percent={percent}
            strokeColor={color}
            classNames={{ indicator: styles.jailPercent }}
          />
        </div>
      ))}
    </div>
  );
}

const formatStage = ({ label, time }: MatchStage) => (time ? `${time} · ${label}` : label);

const CircleShrinkEffect = ({ currentStep }: { currentStep: number }) => {
  // 根据时间点计算圈的大小
  const getCircleSize = (step: number) => {
    switch (step) {
      case 0:
        return 100;
      case 1:
        return 60;
      case 2:
        return 60; // 第一次缩圈结束
      case 3:
        return 20; // 第二次缩圈开始
      case 4:
        return 20; // 第二次缩圈结束
      default:
        return 100;
    }
  };

  const currentSize = getCircleSize(currentStep);

  const isShrinkingStart = (step: number) => {
    return step === 1 || step === 3;
  };

  const getShrinkPhase = (step: number) => {
    if (step === 1) return 'first';
    if (step === 3) return 'second';
    return 'none';
  };

  const isFirstShrinkPhase = (step: number) => {
    return step === 1 || step === 2;
  };

  const isFirstShrinkEnd = (step: number) => {
    return step === 2;
  };

  const isFirstShrinkCompleted = (step: number) => {
    return step >= 2;
  };

  const isSecondShrinkStart = (step: number) => {
    return step === 3;
  };

  const isSecondShrinkEnd = (step: number) => {
    return step === 4;
  };

  const getPreviousSize = (step: number) => {
    switch (step) {
      case 1:
        return 100;
      case 3:
        return 60;
      default:
        return currentSize;
    }
  };

  const shouldPulse = isShrinkingStart(currentStep);
  const previousSize = getPreviousSize(currentStep);
  const shrinkPhase = getShrinkPhase(currentStep);
  const isFirstShrink = isFirstShrinkPhase(currentStep);
  const isFirstShrinkEndPhase = isFirstShrinkEnd(currentStep);
  const isFirstShrinkCompletedPhase = isFirstShrinkCompleted(currentStep);
  const isSecondShrinkStartPhase = isSecondShrinkStart(currentStep);
  const isSecondShrinkEndPhase = isSecondShrinkEnd(currentStep);

  return (
    <div className={styles.circleShrinkContainer} aria-hidden="true">
      <div className={styles.circleShrinkWrapper}>
        {/* 外圈 - 固定大小 */}
        <div
          className={`${styles.circleOuter} ${isFirstShrinkCompletedPhase ? styles.circleOuterFaded : ''} ${isSecondShrinkStartPhase ? styles.circleOuterSecondShrink : ''}`}
        />

        {/* 内圈 - 根据时间点动态变化 */}
        <div
          className={`${styles.circleInner} ${shouldPulse ? styles.circlePulse : ''} ${shrinkPhase === 'second' ? styles.shrinkSecond : ''} ${isFirstShrink ? styles.firstShrinkNoBg : ''} ${isFirstShrinkEndPhase ? styles.firstShrinkEndDark : ''} ${isSecondShrinkStartPhase ? styles.secondShrinkStartDark : ''} ${isSecondShrinkEndPhase ? styles.secondShrinkEndDark : ''}`}
          style={{
            width: `${currentSize}%`,
            height: `${currentSize}%`,
            transition: 'all 0.8s ease-in-out',
          }}
        />

        {/* 脉冲效果圈 - 只在缩圈开始时显示 */}
        {shouldPulse && (
          <div
            className={`${styles.circlePulseRing} ${isSecondShrinkStartPhase ? styles.secondShrinkPulse : ''}`}
            style={{
              width: `${previousSize}%`,
              height: `${previousSize}%`,
            }}
          />
        )}

        {/* 中心点 */}
        <div className={styles.circleCenter} />
      </div>
    </div>
  );
};

const MatchTimeEffects = () => {
  const [selection, setSelection] = useState<{ day: MatchDay; step: number }>({ day: 1, step: 0 });
  const { day, step } = selection;
  const stages = stagesByDay[day];
  const stage = stages[step];
  const dayLabel = dayOptions[day - 1].label;
  const isAfterSecondNightBoss = stage.key === afterSecondNightBoss.key;

  let jailScaling: JailScaling | undefined;
  if (day === 1) {
    jailScaling = jailRows.firstDay;
  } else if (day === 2 && !isAfterSecondNightBoss) {
    const beforeFirstShrinkEnds = stage.key === 'start' || stage.key === 'first-start';
    jailScaling = beforeFirstShrinkEnds ? jailRows.secondDayEarly : jailRows.secondDayLate;
  }

  return (
    <div className={styles.matchTimeEffects}>
      <Segmented<MatchDay>
        className={styles.matchTimeDay}
        aria-label="对局天数"
        options={dayOptions}
        value={day}
        onChange={(nextDay) => setSelection({ day: nextDay, step: 0 })}
      />

      <div className={styles.matchTimeStageLayout}>
        {stages.length > 1 && (
          <div className={styles.matchTimeSteps} role="group" aria-label="对局时点">
            <Steps
              orientation="vertical"
              size="small"
              current={step}
              onChange={(nextStep) => setSelection({ day, step: nextStep })}
              items={stages.map(({ key, time, label }) => ({
                key,
                title: time ?? label,
                content: time ? label : undefined,
              }))}
            />
          </div>
        )}

        <section className={styles.currentMatchStage} aria-labelledby="current-match-stage">
          <div className={styles.currentMatchSummary} aria-live="polite">
            <h6 id="current-match-stage">
              {dayLabel} · {formatStage(stage)}
            </h6>
            <dl className={styles.matchEffectList}>
              <div>
                <dt>
                  <CloudOutlined /> 夜雨伤害
                </dt>
                <dd>
                  {stage.rainDamage ? (
                    <>
                      <strong>{stage.rainDamage}</strong>
                      <span>初入雨区每秒扣血</span>
                      {isAfterSecondNightBoss && <span>第二夜最后一个守夜 Boss 击败约 4 秒后生效</span>}
                    </>
                  ) : day === 3 ? (
                    '缩圈阶段已结束'
                  ) : (
                    '第一次缩圈尚未开始'
                  )}
                </dd>
              </div>
              <div>
                <dt>
                  <LockOutlined /> 封印监牢
                </dt>
                <dd>
                  {jailScaling ? (
                    <>
                      <JailBossStats scaling={jailScaling} />
                      <span>普通监牢开启时锁定 Boss 倍率。</span>
                    </>
                  ) : day === 2 ? (
                    '第二夜结束后无法新开普通封印监牢。'
                  ) : (
                    '夜王战阶段不适用监牢倍率。'
                  )}
                </dd>
              </div>
              <div>
                <dt>
                  <WarningOutlined /> 深夜词条
                </dt>
                <dd>
                  时间越接近夜晚，受到的损伤加剧
                  <span>两档单次受伤倍率 ×1.01／×1.025，当前时点的叠加层数待核实</span>
                </dd>
              </div>
            </dl>
          </div>
          {stage.circleStep !== undefined && <CircleShrinkEffect currentStep={stage.circleStep} />}
        </section>
      </div>

      <Collapse
        size="small"
        items={[
          {
            key: 'rain',
            label: '夜雨伤害对照与持续淋雨',
            children: (
              <div>
                <p className={styles.effectHint}>
                  时间从当天开始计算。前两天均在第一次缩圈开始时进入第一档，在第二次缩圈开始时进入第二档。缩圈结束后沿用当前档。
                </p>
                <Table
                  size="small"
                  bordered
                  pagination={false}
                  rowKey="label"
                  dataSource={rainRows}
                  rowClassName={(row) =>
                    row.day === day && row.damage === stage.rainDamage ? styles.currentEffectRow : ''
                  }
                  columns={[
                    { title: '生效时点', dataIndex: 'label', rowScope: 'row' },
                    { title: '初入雨区每秒扣血', dataIndex: 'damage' },
                  ]}
                />
                <div className={styles.rainDuration}>
                  <strong>持续淋雨</strong>
                  <ul>
                    <li>约 110 秒后，每秒扣除最大生命值 × 3% + 45，持续约 20 秒。</li>
                    <li>约 130 秒后，每 0.1 秒扣除最大生命值 × 0.5% + 30。</li>
                  </ul>
                  <p className={styles.effectHint}>第二夜守夜 Boss 击败后的 2.5 倍伤害也适用于持续淋雨阶段。</p>
                </div>
              </div>
            ),
          },
          {
            key: 'jail',
            label: '封印监牢倍率',
            children: (
              <>
                <p className={styles.effectHint}>
                  100% 为强敌原有的血量或攻击力。普通封印监牢开启后，两项倍率随即锁定。
                </p>
                <ul className={styles.jailComparison} aria-label="普通封印监牢各时段的 Boss 倍率">
                  {Object.values(jailRows).map((row) => (
                    <li key={row.label} aria-current={row === jailScaling ? 'time' : undefined}>
                      <div className={styles.jailPeriod}>
                        <strong>{row.label}</strong>
                        {row === jailScaling && <span>当前时点</span>}
                      </div>
                      <JailBossStats scaling={row} />
                    </li>
                  ))}
                </ul>
                <p className={styles.effectDetail}>
                  第二天各强敌另有独立的格挡精力伤害修正，普通监牢解包条目为 ×1.10 或 ×1.20。
                </p>
              </>
            ),
          },
          {
            key: 'deep-night',
            label: '深夜词条 时间越接近夜晚，受到的损伤加剧',
            children: (
              <>
                <strong>8771000 时间越接近夜晚，受到的损伤加剧</strong>
                <p className={styles.effectDetail}>
                  随当天结束临近，受到的损伤分阶段增加。两档词条（8771000／8771050）对物理、魔力、火焰、雷电和神圣的单次受伤倍率均为
                  ×1.01／×1.025。具体触发时点、叠加方式与跨天规则待核实。
                </p>
              </>
            ),
          },
        ]}
      />
    </div>
  );
};

export default MatchTimeEffects;

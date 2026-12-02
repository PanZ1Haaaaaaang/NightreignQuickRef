import { useState } from 'react';
import { CloudOutlined, LockOutlined, WarningOutlined } from '@ant-design/icons';
import { Collapse, Segmented, Steps, Table } from 'antd';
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
  const isShrinkingDay = day < 3 && !isAfterSecondNightBoss;

  let jailReference: string | undefined;
  if (isShrinkingDay) {
    if (day === 1) {
      jailReference = '血量 55%，攻击力 53%';
    } else {
      const beforeFirstShrinkEnds = stage.key === 'start' || stage.key === 'first-start';
      jailReference = beforeFirstShrinkEnds ? '血量 75%，攻击力 80%' : '血量 100%，攻击力 100%';
    }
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
                  {isShrinkingDay ? '强敌血量与攻击力受对局时间影响，当前倍率待核实。' : '此阶段暂无强敌倍率记录。'}
                </dd>
              </div>
              <div>
                <dt>
                  <WarningOutlined /> 深夜词条
                </dt>
                <dd>
                  时间越接近夜晚，受到的损伤加剧<span>当前时点的效果待核实</span>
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
              <div className={styles.nightRain}>
                <p className={styles.rainHint}>
                  基础伤害在每次缩圈开始时切换，缩圈结束后沿用当前档。第二天第一次缩圈开始时回到第一档。
                </p>
                <Table
                  size="small"
                  bordered
                  pagination={false}
                  rowKey="label"
                  dataSource={rainRows}
                  rowClassName={(row) =>
                    row.day === day && row.damage === stage.rainDamage ? styles.rainCurrentStage : ''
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
                  <p className={styles.rainHint}>第二夜守夜 Boss 击败后的 2.5 倍伤害也适用于持续淋雨阶段。</p>
                </div>
              </div>
            ),
          },
          {
            key: 'jail',
            label: '封印监牢倍率（旧数据，待核实）',
            children: jailReference
              ? `${dayLabel}当前时点的旧参考值为${jailReference}。`
              : '旧数据仅覆盖前两天的缩圈流程。',
          },
          {
            key: 'deep-night',
            label: '深夜词条 8771000',
            children: (
              <>
                <strong>时间越接近夜晚，受到的损伤加剧</strong>
                <p className={styles.effectDetail}>
                  词条说明为越接近当天结束，受到的损伤分阶段增加。具体触发时点、增伤幅度与跨天规则待核实。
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

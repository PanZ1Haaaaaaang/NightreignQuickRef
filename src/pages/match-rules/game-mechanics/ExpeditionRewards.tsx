import { useState } from 'react';
import { Button, Checkbox, Grid, InputNumber, Segmented, Select } from 'antd';
import { nightlordImageOf } from '@/assets/icons/nightlords';
import murkIcon from '@/assets/icons/s19951.webp';
import sigilIcon from '@/assets/icons/s19952.webp';
import GameIcon from '@/components/common/GameIcon';
import Panel from '@/components/common/Panel';
import rewards from '@/data/zh-CN/expedition-rewards.json';
import clues from '@/data/zh-CN/nightlord-clues.json';
import nightlords from '@/data/zh-CN/nightlords.json';
import { calculateRewards, sigilRange } from './rewardCalculation';
import type { Counts, RewardRow, TowerCount } from './rewardCalculation';
import RewardReference from './RewardReference';
import styles from './expeditionRewards.module.css';

const blankCounts: Counts = { enemies: null, bosses: null, treasures: null };
const fields = [
  { key: 'enemies', label: '打倒的敌人' },
  { key: 'bosses', label: '打倒的强敌' },
  { key: 'treasures', label: '发现的宝物' },
] as const;
const outcomes = rewards.outcomes.map(({ label }, index) => ({ label, value: index }));
const towerOptions = ([0, 1, 2] as const).map((value) => ({ label: `${value} 座`, value }));
const depthOptions = rewards.deep.map(({ depth }, index) => ({ label: depth, value: index }));
const targets = rewards.normal.targets.flatMap(({ names }, groupIndex) =>
  names.map((name) => {
    const id = clues.nightlords.find((boss) => boss.name === name)?.id;
    const icons = nightlords.find((boss) => boss.id === id)?.icons;
    return { name, groupIndex, icons };
  }),
);

interface Selection {
  mode: RewardRow['mode'];
  bossIndex: number;
  form: '普通夜王' | '永夜王';
  depthIndex: number;
  outcomeIndex: number;
  firstDefeat: boolean;
}

const initialSelection: Selection = {
  mode: '普通模式',
  bossIndex: 0,
  form: '普通夜王',
  depthIndex: 0,
  outcomeIndex: 0,
  firstDefeat: false,
};

function everdarkRestriction({ mode, bossIndex, depthIndex }: Selection) {
  const { name, groupIndex } = targets[bossIndex];
  if (!rewards.normal.targets[groupIndex].everdark) return `${name}没有永夜王形态。`;
  if (mode === '深夜模式' && rewards.deep[depthIndex].sigils === null) return '深度 1 只会出现普通夜王。';
}

const format = (value: number) => value.toLocaleString('zh-CN');
const rounded = (value: number) => (
  <>
    {!Number.isInteger(value) && <span>{format(value)} → </span>}
    <b>{format(Math.floor(value))}</b>
  </>
);

export default function ExpeditionRewards() {
  const { md } = Grid.useBreakpoint();
  const [selection, setSelection] = useState(initialSelection);
  const [counts, setCounts] = useState(blankCounts);
  const [towerCount, setTowerCount] = useState<TowerCount>(0);
  const { mode, bossIndex, form, depthIndex, outcomeIndex, firstDefeat } = selection;
  const outcome = rewards.outcomes[outcomeIndex];
  const { won, rawExtra, extra, bonus, normalRows, deepRows, rows } = calculateRewards(outcome, counts, towerCount);

  const deep = mode === '深夜模式';
  const everdark = form === '永夜王';
  const restriction = everdarkRestriction(selection);
  const target = targets[bossIndex];
  const current = deep ? deepRows[depthIndex] : normalRows[target.groupIndex];
  const murk = everdark && current.everdark ? current.everdark : current.regular;
  const sigils = everdark && won ? current.sigils : 0;
  const depth = rewards.deep[depthIndex].depth;
  const rateSource = deep ? current.target : everdark && won ? '击败永夜王' : target.name;

  const update = (change: Partial<Selection>) => {
    const next = { ...selection, ...change };
    if (everdarkRestriction(next)) next.form = '普通夜王';
    if (
      next.bossIndex !== bossIndex ||
      next.form !== '永夜王' ||
      rewards.outcomes[next.outcomeIndex].key !== 'victory'
    ) {
      next.firstDefeat = false;
    }
    setSelection(next);
  };

  const reset = () => {
    setSelection(initialSelection);
    setCounts(blankCounts);
    setTowerCount(0);
  };

  const outcomeProps = {
    'aria-label': '结算时点',
    options: outcomes,
    value: outcomeIndex,
    onChange: (index: number) => update({ outcomeIndex: index }),
  };

  return (
    <div className={styles.root}>
      <div className={styles.heading}>
        <h3>单局结算试算</h3>
        <Button onClick={reset}>重置</Button>
      </div>
      <div className={styles.calculator}>
        <Panel className={styles.form}>
          <div className={styles.settings}>
            <div className={styles.field}>
              <span>出击模式</span>
              <Segmented<Selection['mode']>
                block
                aria-label="出击模式"
                options={['普通模式', '深夜模式']}
                value={mode}
                onChange={(mode) => update({ mode })}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="reward-nightlord">夜王名称</label>
              <Select
                id="reward-nightlord"
                value={bossIndex}
                onChange={(bossIndex) => update({ bossIndex })}
                options={targets.map(({ name, icons }, index) => {
                  const icon = everdark && icons?.everdark ? icons.everdark : icons?.normal;
                  return {
                    value: index,
                    label: (
                      <span className={styles.boss}>
                        <GameIcon src={icon ? nightlordImageOf(icon) : undefined} size={24} loading="lazy" />
                        {name}
                      </span>
                    ),
                  };
                })}
              />
            </div>
            <div className={styles.formChoice}>
              <span>夜王形态</span>
              <Segmented<Selection['form']>
                block
                aria-label="夜王形态"
                options={['普通夜王', { label: '永夜王', value: '永夜王', disabled: !!restriction }]}
                value={form}
                onChange={(form) => update({ form })}
              />
            </div>
            {deep && (
              <div className={styles.depth}>
                <span>对局深度</span>
                <Segmented<number>
                  block
                  aria-label="对局深度"
                  options={depthOptions}
                  value={depthIndex}
                  onChange={(depthIndex) => update({ depthIndex })}
                />
              </div>
            )}
            <div className={styles.outcome}>
              <span>结算时点</span>
              {md ? <Segmented block {...outcomeProps} /> : <Select {...outcomeProps} />}
            </div>
            <div className={styles.field}>
              <span>大空洞塔顶</span>
              <Segmented<TowerCount>
                block
                aria-label="已领取大卢恩的虚像的塔数"
                options={towerOptions}
                value={towerCount}
                onChange={setTowerCount}
              />
            </div>
          </div>
          {restriction && <p>{restriction}</p>}
          {everdark && won && (
            <Checkbox checked={firstDefeat} onChange={(event) => update({ firstDefeat: event.target.checked })}>
              首次击败永夜王「{target.name}」（额外 {rewards.firstDefeatBonus} 枚为王之证，推算）
            </Checkbox>
          )}
          <div className={styles.fields}>
            {fields.map(({ key, label }) => (
              <div key={key} className={styles.field}>
                <label htmlFor={`reward-${key}`}>
                  {label} <small>×{rewards.extraRates[key]}</small>
                </label>
                <InputNumber<number>
                  id={`reward-${key}`}
                  placeholder="0"
                  min={0}
                  precision={0}
                  value={counts[key]}
                  onChange={(value) => setCounts({ ...counts, [key]: value })}
                />
              </div>
            ))}
          </div>
          <p>按结算画面填写，留空按 0 计算。敌人数已包含 Boss，开箱、拾取白点和领取潜在能力球都计入宝物。</p>
        </Panel>

        <Panel className={styles.result}>
          <div className={styles.totals} role="status" aria-live="polite" aria-atomic="true">
            <div>
              <GameIcon src={murkIcon} size={44} />
              <div>
                暗痕<strong>{format(murk.amount)}</strong>
              </div>
            </div>
            <div>
              <GameIcon src={sigilIcon} size={44} />
              <div>
                为王之证{sigils && (deep || firstDefeat) ? '（推算）' : ''}
                <strong>
                  {sigilRange(sigils, firstDefeat)} <small>枚</small>
                </strong>
              </div>
            </div>
          </div>
          <div className={styles.details}>
            <div className={styles.heading}>
              <h4>计算过程</h4>
              <small>
                {rateSource} ×{murk.rate}
              </small>
            </div>
            <dl>
              <div>
                <dt>基础值</dt>
                <dd>
                  {outcome.label} <b>{format(outcome.base)}</b>
                </dd>
              </div>
              <div>
                <dt>额外值</dt>
                <dd>
                  {fields.map(({ key }) => `${counts[key] ?? 0} × ${rewards.extraRates[key]}`).join(' ＋ ')} ＝{' '}
                  {rounded(rawExtra)}
                </dd>
              </div>
              <div>
                <dt>倍率结算</dt>
                <dd>
                  ({format(outcome.base)} ＋ {format(extra)}) × {murk.rate} ＝ {rounded(murk.scaled)}
                </dd>
              </div>
              <div>
                <dt>暗痕合计</dt>
                <dd>
                  {format(Math.floor(murk.scaled))} ＋ 塔顶 {format(bonus)} ＝ <b>{format(murk.amount)}</b>
                </dd>
              </div>
              <div>
                <dt>为王之证</dt>
                <dd>
                  {sigils ? (
                    <>
                      基础 {sigils} ＋ 随机 0～{rewards.maxExtraSigils}
                      {firstDefeat && ` ＋ 首胜 ${rewards.firstDefeatBonus}`} ＝{' '}
                      <b>{sigilRange(sigils, firstDefeat)} 枚</b>
                    </>
                  ) : won ? (
                    '击败普通夜王不获得为王之证。'
                  ) : (
                    '本局失败，不获得为王之证。'
                  )}
                </dd>
              </div>
            </dl>
            <p>额外值和倍率结算均向下取整。塔顶每座另加 {format(rewards.greatRuneBonus)} 暗痕。</p>
            {!deep && everdark && !won && <p>挑战永夜王失败时，使用对应普通夜王的倍率。</p>}
            {deep && depth >= rewards.challenges.minDepth && <p>地图信息缺失或夜王信息缺失时，暂按同深度结算。</p>}
          </div>
        </Panel>
      </div>
      <RewardReference rows={rows} current={current} won={won} />
    </div>
  );
}

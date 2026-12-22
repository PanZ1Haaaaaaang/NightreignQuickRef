import rewards from '@/data/zh-CN/expedition-rewards.json';

export type Counts = Record<keyof typeof rewards.extraRates, number | null>;
export type TowerCount = 0 | 1 | 2;

interface MurkReward {
  rate: number;
  scaled: number;
  amount: number;
}

export interface RewardRow {
  mode: '普通模式' | '深夜模式';
  target: string;
  regular: MurkReward;
  everdark: MurkReward | null;
  sigils: number | null;
}

// 先把两位小数转为整数，避免 2000 × 1.15 之类的结果在向下取整时少 1。
const hundredths = (value: number) => Math.round(value * 100);

export function calculateRewards(outcome: (typeof rewards.outcomes)[number], counts: Counts, towerCount: TowerCount) {
  const { extraRates, normal } = rewards;
  const rawExtra =
    ((counts.enemies ?? 0) * hundredths(extraRates.enemies) +
      (counts.bosses ?? 0) * hundredths(extraRates.bosses) +
      (counts.treasures ?? 0) * hundredths(extraRates.treasures)) /
    100;
  const extra = Math.floor(rawExtra);
  const bonus = towerCount * rewards.greatRuneBonus;
  const won = outcome.key === 'victory';
  const murk = (rate: number): MurkReward => {
    const scaled = ((outcome.base + extra) * hundredths(rate)) / 100;
    return { rate, scaled, amount: Math.floor(scaled) + bonus };
  };

  const normalRows = normal.targets.map(({ names, rate, everdark }): RewardRow => ({
    mode: '普通模式',
    target: names.join('、'),
    regular: murk(rate),
    everdark: everdark ? murk(won ? normal.everdarkVictoryRate : rate) : null,
    sigils: won ? (everdark ? normal.sigils : null) : 0,
  }));
  const deepRows = rewards.deep.map(({ depth, rate, sigils }): RewardRow => ({
    mode: '深夜模式',
    target: `深度 ${depth}`,
    regular: murk(rate),
    everdark: sigils === null ? null : murk(rate),
    sigils: won ? sigils : 0,
  }));

  return { won, rawExtra, extra, bonus, normalRows, deepRows, rows: [...normalRows, ...deepRows] };
}

export function sigilRange(base: number | null, firstDefeat: boolean) {
  if (base === null) return '—';
  if (!base) return '0';
  const minimum = base + (firstDefeat ? rewards.firstDefeatBonus : 0);
  return `${minimum}～${minimum + rewards.maxExtraSigils}`;
}

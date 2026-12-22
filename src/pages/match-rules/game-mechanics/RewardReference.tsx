import { Collapse, Grid, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import murkIcon from '@/assets/icons/s19951.webp';
import sigilIcon from '@/assets/icons/s19952.webp';
import GameIcon from '@/components/common/GameIcon';
import { GREAT_HOLLOW_TOWER_REFERENCE, MURK_REFERENCE, SIGIL_REFERENCES } from '@/config/dataSourceConfig';
import { NIGHTREIGN_VERSION } from '@/config/versionConfig';
import rewards from '@/data/zh-CN/expedition-rewards.json';
import { sigilRange } from './rewardCalculation';
import type { RewardRow } from './rewardCalculation';
import styles from './expeditionRewards.module.css';

const { challenges } = rewards;

const currency = (icon: string, label: string) => (
  <span className={styles.currency}>
    <GameIcon src={icon} size={32} />
    {label}
  </span>
);

const murkAmount = (reward: RewardRow['everdark']) =>
  reward ? (
    <span className={styles.amount}>
      <b>{reward.amount.toLocaleString('zh-CN')}</b>
      <small>×{reward.rate}</small>
    </span>
  ) : (
    '—'
  );

function rewardColumns(compact: boolean, won: boolean): TableColumnsType<RewardRow> {
  const murk = currency(murkIcon, '暗痕');
  const sigils = currency(sigilIcon, '为王之证');
  if (compact) {
    return [
      {
        title: '出击条件',
        width: '33%',
        render: (_, row) => (
          <div>
            <small>{row.mode}</small>
            <div>{row.target}</div>
          </div>
        ),
      },
      {
        title: murk,
        align: 'center',
        render: (_, row) => (
          <div className={styles.pair}>
            <div>
              <small>普通夜王</small>
              {murkAmount(row.regular)}
            </div>
            {row.everdark && (
              <div>
                <small>永夜王</small>
                {murkAmount(row.everdark)}
              </div>
            )}
          </div>
        ),
      },
      {
        title: sigils,
        align: 'center',
        render: (_, row) =>
          row.sigils ? (
            <div className={styles.pair}>
              <div>
                <small>再次击败</small>
                {sigilRange(row.sigils, false)}
              </div>
              <div>
                <small>首胜推算</small>
                {sigilRange(row.sigils, true)}
              </div>
            </div>
          ) : (
            (row.sigils ?? '—')
          ),
      },
    ];
  }

  const normalCount = rewards.normal.targets.length;
  return [
    {
      title: '模式',
      dataIndex: 'mode',
      width: '13%',
      align: 'center',
      onCell: (_, index) => ({ rowSpan: index === 0 ? normalCount : index === normalCount ? rewards.deep.length : 0 }),
    },
    { title: '夜王 / 深度', dataIndex: 'target', width: '25%' },
    {
      title: murk,
      children: [
        { title: '普通夜王', align: 'center', dataIndex: 'regular', render: murkAmount },
        { title: '永夜王', align: 'center', dataIndex: 'everdark', render: murkAmount },
      ],
    },
    won
      ? {
          title: sigils,
          children: [
            { title: '再次击败', align: 'center', render: (_, row) => sigilRange(row.sigils, false) },
            { title: '首胜推算', align: 'center', render: (_, row) => sigilRange(row.sigils, true) },
          ],
        }
      : { title: sigils, align: 'center', dataIndex: 'sigils' },
  ];
}

interface RewardReferenceProps {
  rows: RewardRow[];
  current: RewardRow;
  won: boolean;
}

export default function RewardReference({ rows, current, won }: RewardReferenceProps) {
  const { md } = Grid.useBreakpoint();
  return (
    <>
      <Collapse
        size={md ? 'medium' : 'small'}
        items={[
          {
            key: 'comparison',
            label: '全部模式奖励对照表',
            children: (
              <div>
                <p className={styles.tip}>
                  表中暗痕已计入倍率。
                  {won
                    ? '只有击败永夜王才能获得为王之证，每位永夜王的首胜奖励单独计算。'
                    : '本局失败，获得 0 枚为王之证。普通模式挑战永夜王失败时，使用对应普通夜王的暗痕倍率。'}
                </p>
                <Table<RewardRow>
                  className={styles.table}
                  size="small"
                  rowKey="target"
                  tableLayout="fixed"
                  bordered
                  pagination={false}
                  columns={rewardColumns(!md, won)}
                  dataSource={rows}
                  rowClassName={(row) => (row === current ? styles.currentRow : '')}
                />
                <p className={styles.caption}>
                  「—」表示没有对应的永夜王。深度 1 只会出现普通夜王，深度 2 起才可能遇到永夜王。
                </p>
              </div>
            ),
          },
          {
            key: 'rules',
            label: '结算规则与随机隐藏事件',
            children: (
              <div className={styles.notes}>
                <section>
                  <h4>暗痕怎么算</h4>
                  <p>三项统计分别乘上方系数，相加后向下取整得到额外值。基础值和额外值相加后再乘倍率，向下取整。</p>
                  <p>普通模式击败永夜王统一按 ×{rewards.normal.everdarkVictoryRate} 结算。深夜模式按本局深度取倍率。</p>
                  <p>
                    大空洞两座塔的「大卢恩的虚像」可分别领取。每座额外获得 {rewards.greatRuneBonus} 暗痕，两座合计{' '}
                    {2 * rewards.greatRuneBonus} 暗痕。胜负均可获得，塔顶奖励不乘倍率。
                  </p>
                </section>
                <section>
                  <h4>为王之证为什么有区间</h4>
                  <p>
                    击败永夜王有机会额外获得 1 或 {rewards.maxExtraSigils} 枚。首胜按常规奖励再加{' '}
                    {rewards.firstDefeatBonus} 枚推算。
                  </p>
                  <p>深夜各档数量根据结算参数和玩家记录推算，深度 2 样本较少，各档首胜奖励待实测。</p>
                </section>
                <section>
                  <h4>随机隐藏事件</h4>
                  <p>
                    深度 {challenges.minDepth} 起，地图信息缺失 {challenges.missingMap}%、夜王信息缺失{' '}
                    {challenges.hiddenNightlord}%、无隐藏事件 {challenges.none}%。
                  </p>
                  <p>两种事件会影响深夜评分。尚未查到独立的货币加成，暂按同深度、同胜负结算。</p>
                </section>
              </div>
            ),
          },
        ]}
      />
      <footer className={styles.sources}>
        <div>
          Smithbox · Reg Ver. {NIGHTREIGN_VERSION.regulationVersion} · SessionRewardCommonParam /
          SessionRewardByModeRankParam / NightBossMenuParam / ChaosMatchingRankControlParam
        </div>
        <div>
          {[MURK_REFERENCE, GREAT_HOLLOW_TOWER_REFERENCE, ...SIGIL_REFERENCES].map(({ title, url }) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              {title}
            </a>
          ))}
        </div>
      </footer>
    </>
  );
}

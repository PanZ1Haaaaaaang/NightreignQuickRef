import React from 'react';
import type { PageTabProps } from '@/config/navigationConfig';
import { Typography, Timeline, Table, Alert, Tabs, Spin } from 'antd';
import {
  CheckCircleTwoTone,
  ClockCircleTwoTone,
  FireTwoTone,
  HeartTwoTone,
  MoneyCollectTwoTone,
  PauseCircleTwoTone,
  ThunderboltTwoTone,
  PlayCircleTwoTone,
  MessageOutlined,
  TrophyTwoTone,
} from '@ant-design/icons';
import RecoveryCalculator from './RecoveryCalculator';
import ImpulseView from './ImpulseView';
import AggroView from './AggroView';
import MatchTimeEffects from './MatchTimeEffects';
import DataSourceTooltip from '@/components/DataSourceTooltip';
import GiscusComments from '@/components/GiscusComments';
import PageShell from '@/components/common/PageShell';
import Panel from '@/components/common/Panel';
import styles from './gameMechanicsView.module.css';

const { Title, Text } = Typography;
const ExpeditionRewards = React.lazy(() => import('./ExpeditionRewards'));
const RescueView = React.lazy(() => import('./RescueView'));

interface GameMechanicsViewProps extends PageTabProps {
  functionName: string;
}

const GameMechanicsView: React.FC<GameMechanicsViewProps> = ({
  functionName,
  activeSubTab: activeMechanicsTab,
  onSubTabChange,
}) => {
  if (functionName === '游戏机制') {
    return (
      <PageShell className={styles.gameMechanicsContainer}>
        <Tabs
          className={styles.mechanicsTabs}
          type="card"
          activeKey={activeMechanicsTab}
          onChange={onSubTabChange}
          items={[
            { key: '游戏时间机制', label: '⏰ 游戏时间机制' },
            { key: '深夜模式评分规则', label: '🌌 深夜模式评分规则' },
            { key: '暗痕、为王之证赚取', label: '🪙 暗痕、为王之证赚取' },
            { key: '回血量计算器', label: '❤️ 回血量计算器' },
            { key: '救人值', label: '🛟 救人值' },
            { key: '冲击力机制', label: '💥 冲击力机制' },
            { key: '仇恨机制', label: '😡 仇恨机制' },
          ]}
        />
        <div className={styles.mechanicsLayout}>
          {activeMechanicsTab === '游戏时间机制' && (
            <>
              {/* 游戏时间机制 - 自定义宽度比例 2:1 */}
              <div
                className={`${styles.mechanicsGrid} ${styles.customColumns}`}
                style={{ '--mechanics-grid-columns': '1.2fr 2fr' } as React.CSSProperties}
              >
                <Panel className={styles.mechanicPanel} id="game-time-mechanism">
                  <div className={styles.cardContent}>
                    <div className={styles.cardTitleSection}>
                      <Title level={5} className={styles.mechanicCardTitle}>
                        <ClockCircleTwoTone twoToneColor="blue" />
                        游戏时间机制
                      </Title>
                    </div>
                    <div className={styles.cardBody}>
                      <div className={styles.mechanicTimeline}>
                        <Timeline
                          mode="start"
                          items={[
                            {
                              icon: <PauseCircleTwoTone twoToneColor="#52c41a" style={{ fontSize: '16px' }} />,
                              content: 'Day 1 / Day 2 开始',
                              color: 'green',
                              title: '0:00',
                            },
                            {
                              icon: <ThunderboltTwoTone />,
                              content: '4.5 min',
                            },
                            {
                              icon: <ClockCircleTwoTone />,
                              content: '第一次缩圈开始',
                              title: '4:30',
                            },
                            {
                              icon: <ThunderboltTwoTone />,
                              content: '3 min',
                            },
                            {
                              icon: <CheckCircleTwoTone twoToneColor="#52c41a" style={{ fontSize: '16px' }} />,
                              content: '第一次缩圈结束',
                              title: '7:30',
                            },
                            {
                              icon: <ThunderboltTwoTone />,
                              content: '3.5 min',
                            },
                            {
                              icon: <ClockCircleTwoTone />,
                              content: '第二次缩圈开始',
                              title: '11:00',
                            },
                            {
                              icon: <ThunderboltTwoTone />,
                              content: '3 min',
                            },
                            {
                              icon: <CheckCircleTwoTone twoToneColor="#52c41a" style={{ fontSize: '16px' }} />,
                              content: '第二次缩圈结束',
                              title: '14:00',
                            },
                            {
                              icon: <FireTwoTone twoToneColor="red" />,
                              content: '战斗!',
                            },
                            {
                              icon: <HeartTwoTone twoToneColor="#eb2f96" />,
                              content: 'Day 2 开始 / 最终Boss战',
                              color: 'green',
                              title: '0:00',
                            },
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                </Panel>

                {/* 右侧小卡片 - 升级所需卢恩 */}
                <Panel className={styles.mechanicPanel} id="runes-required">
                  <div className={styles.cardContent}>
                    <div className={styles.cardTitleSection}>
                      <Title level={5} className={styles.mechanicCardTitle}>
                        <MoneyCollectTwoTone twoToneColor="#faad14" />
                        升级所需卢恩
                      </Title>
                    </div>
                    <div className={styles.cardBody}>
                      <div className={styles.runesTableContainer}>
                        {/* 第一栏 - 1-8级 */}
                        <div className={styles.runesColumn}>
                          <Table
                            dataSource={[
                              { key: '1', level: '1', runes: '0', totalCost: '-' },
                              { key: '2', level: '2', runes: '3,698', totalCost: '3,698' },
                              { key: '3', level: '3', runes: '7,922', totalCost: '11,620' },
                              { key: '4', level: '4', runes: '12,348', totalCost: '23,968' },
                              { key: '5', level: '5', runes: '16,978', totalCost: '40,946' },
                              { key: '6', level: '6', runes: '21,818', totalCost: '62,764' },
                              { key: '7', level: '7', runes: '26,869', totalCost: '89,633' },
                              { key: '8', level: '8', runes: '32,137', totalCost: '121,770' },
                            ]}
                            columns={[
                              {
                                title: '等级',
                                dataIndex: 'level',
                                key: 'level',
                                width: '33%',
                              },
                              {
                                title: '所需卢恩',
                                dataIndex: 'runes',
                                key: 'runes',
                                width: '33%',
                                render: (text) => <span style={{ color: '#1890ff' }}>{text}</span>,
                              },
                              {
                                title: '总成本',
                                dataIndex: 'totalCost',
                                key: 'totalCost',
                                width: '34%',
                              },
                            ]}
                            pagination={false}
                            size="small"
                            bordered
                            style={{ marginTop: '8px' }}
                          />
                        </div>

                        {/* 第二栏 - 9-15级 */}
                        <div className={styles.runesColumn}>
                          <Table
                            dataSource={[
                              { key: '9', level: '9', runes: '37,624', totalCost: '159,394' },
                              { key: '10', level: '10', runes: '43,335', totalCost: '202,729' },
                              { key: '11', level: '11', runes: '49,271', totalCost: '252,000' },
                              { key: '12', level: '12', runes: '55,439', totalCost: '307,439' },
                              { key: '13', level: '13', runes: '61,840', totalCost: '369,279' },
                              { key: '14', level: '14', runes: '68,479', totalCost: '437,758' },
                              { key: '15', level: '15', runes: '75,358', totalCost: '513,116' },
                              { key: 'total', level: '总计', runes: '513,336', totalCost: '-' },
                            ]}
                            columns={[
                              {
                                title: '等级',
                                dataIndex: 'level',
                                key: 'level',
                                width: '33%',
                              },
                              {
                                title: '所需卢恩',
                                dataIndex: 'runes',
                                key: 'runes',
                                width: '33%',
                                render: (text) => (
                                  <span
                                    style={{
                                      color: '#1890ff',
                                    }}
                                  >
                                    {text}
                                  </span>
                                ),
                              },
                              {
                                title: '总成本',
                                dataIndex: 'totalCost',
                                key: 'totalCost',
                                width: '34%',
                              },
                            ]}
                            pagination={false}
                            size="small"
                            bordered
                            style={{ marginTop: '8px' }}
                          />
                        </div>
                      </div>

                      {/* 升级所需卢恩注释信息 */}
                      <Alert
                        // 加一个title：小提示
                        description={
                          <div className="dodge-frames-tips">
                            <div className="tip-item">
                              1. 角色 3 级可使用<strong style={{ color: '#0360b8' }}>蓝色武器</strong>， 7 级可使用
                              <strong style={{ color: '#722ed1' }}>紫色武器</strong>， 10 级可使用
                              <strong style={{ color: '#faad14' }}>金色武器</strong>。
                            </div>
                            <div className="tip-item">
                              2. 如果当前卢恩足够升级，左上角显示等级的数字左边会出现一个白色箭头(局内)。
                            </div>
                            <div className="tip-item">
                              3. 单人模式获得1.5倍卢恩 | 双人模式获得1.3倍卢恩 | 三人模式获得1倍卢恩
                            </div>
                          </div>
                        }
                        type="info"
                        showIcon={false}
                        style={{ marginTop: '15px' }}
                      />
                    </div>
                  </div>
                </Panel>
              </div>

              <div className={styles.mechanicsGrid}>
                <Panel className={`${styles.mechanicPanel} ${styles.matchTimePanel}`} id="prison-rain-mechanism">
                  <div className={styles.cardContent}>
                    <div className={styles.cardTitleSection}>
                      <Title level={5} className={styles.mechanicCardTitle}>
                        <PlayCircleTwoTone twoToneColor="#722ed1" />
                        对局时点与效果
                      </Title>
                    </div>
                    <div className={styles.cardBody}>
                      <MatchTimeEffects />
                    </div>
                  </div>
                </Panel>
              </div>
            </>
          )}

          {activeMechanicsTab === '深夜模式评分规则' && (
            <>
              {/* 评分系统板块 */}
              <div className={styles.mechanicsGrid}>
                <div className={styles.mechanicPlain} id="deep-night-rating-rules">
                  <div className={styles.cardContent}>
                    <div className={styles.cardTitleSection}>
                      <Title level={5} className={styles.mechanicCardTitle}>
                        <TrophyTwoTone twoToneColor="#faad14" />
                        深夜模式评分规则
                      </Title>
                    </div>
                    <div className={styles.cardBody}>
                      <div className="rating-system-content">
                        <div className="rating-table-section">
                          <Title level={5} style={{ marginBottom: '16px', fontSize: '16px' }}>
                            评分规则
                          </Title>
                          <Table
                            dataSource={[
                              {
                                key: '1',
                                depthLevel: '深度一 (0-999)',
                                firstDayLoss: '-0',
                                secondDayLoss: '-0',
                                finalDayLoss: '-0',
                                victory: '+200',
                              },
                              {
                                key: '2',
                                depthLevel: '深度二 (1000-1999)',
                                firstDayLoss: '-200',
                                secondDayLoss: '-100',
                                finalDayLoss: '-0',
                                victory: '+200',
                              },
                              {
                                key: '3',
                                depthLevel: '深度三 (2000-3999)',
                                firstDayLoss: '-400',
                                secondDayLoss: '-300',
                                finalDayLoss: '-200',
                                victory: '+200',
                              },
                              {
                                key: '4',
                                depthLevel: '深度四 (4000-5999)',
                                firstDayLoss: '-600',
                                secondDayLoss: '-500',
                                finalDayLoss: '-400',
                                victory: '+200',
                              },
                              {
                                key: '5',
                                depthLevel: '深度五 (6000+)',
                                firstDayLoss: '-800',
                                secondDayLoss: '-700',
                                finalDayLoss: '-600',
                                victory: '+200',
                              },
                            ]}
                            columns={[
                              {
                                title: '深度等级',
                                dataIndex: 'depthLevel',
                                key: 'depthLevel',
                                width: '20%',
                                align: 'left',
                              },
                              {
                                title: 'Day 1 落败',
                                dataIndex: 'firstDayLoss',
                                key: 'firstDayLoss',
                                width: '20%',
                                align: 'center',
                                render: (text) => (
                                  <span style={{ color: text.startsWith('+') ? '#52c41a' : '#1890ff' }}>{text}</span>
                                ),
                              },
                              {
                                title: 'Day 2 落败',
                                dataIndex: 'secondDayLoss',
                                key: 'secondDayLoss',
                                width: '20%',
                                align: 'center',
                                render: (text) => (
                                  <span style={{ color: text.startsWith('+') ? '#52c41a' : '#1890ff' }}>{text}</span>
                                ),
                              },
                              {
                                title: 'Day 3 落败',
                                dataIndex: 'finalDayLoss',
                                key: 'finalDayLoss',
                                width: '20%',
                                align: 'center',
                                render: (text) => (
                                  <span style={{ color: text.startsWith('+') ? '#52c41a' : '#1890ff' }}>{text}</span>
                                ),
                              },
                              {
                                title: '胜利',
                                dataIndex: 'victory',
                                key: 'victory',
                                width: '20%',
                                align: 'center',
                                render: (text) => (
                                  <span style={{ color: text.startsWith('+') ? '#52c41a' : '#1890ff' }}>{text}</span>
                                ),
                              },
                            ]}
                            pagination={false}
                            size="small"
                            bordered
                          />
                        </div>

                        {/* 条件修正表 */}
                        <div className="rating-table-section" style={{ marginTop: '24px' }}>
                          <Title level={5} style={{ marginBottom: '16px', fontSize: '16px' }}>
                            评分修正
                          </Title>
                          <Table
                            dataSource={[
                              {
                                key: '1',
                                condition: '隐藏地图',
                                lossModifier: '+200',
                                winModifier: '+100',
                                description: '随机位置在地图上不可见【仅限等级3+】',
                              },
                              {
                                key: '2',
                                condition: '隐藏夜王',
                                lossModifier: '+200',
                                winModifier: '+100',
                                description: '夜王身份在进Boss房前隐藏【仅限等级3+】',
                              },
                              {
                                key: '3',
                                condition: '其他玩家提前退出',
                                lossModifier: '50%',
                                winModifier: '无',
                                description: '其他玩家提前退出时，惩罚减半',
                              },
                              {
                                key: '4',
                                condition: '自己提前退出',
                                lossModifier: '无',
                                winModifier: '无',
                                description: '无论输赢，都会在未来的游戏中结算惩罚（按照退出时间点判负）',
                              },
                              {
                                key: '5',
                                condition: '高1级匹配',
                                lossModifier: '+50',
                                winModifier: '+50',
                                description: '对局深度比自己深度多1级时，结算时额外+50',
                              },
                              {
                                key: '6',
                                condition: '低1级匹配',
                                lossModifier: '-50',
                                winModifier: '-50',
                                description: '对局深度比自己深度少1级时，结算时额外-50',
                              },
                            ]}
                            columns={[
                              {
                                title: '条件',
                                dataIndex: 'condition',
                                key: 'condition',
                                width: '20%',
                                align: 'left',
                              },
                              {
                                title: '落败时修正',
                                dataIndex: 'lossModifier',
                                key: 'lossModifier',
                                width: '15%',
                                align: 'center',
                                render: (text) => (
                                  <span
                                    style={{
                                      color: text.startsWith('+') ? '#52c41a' : '#1890ff',
                                    }}
                                  >
                                    {text}
                                  </span>
                                ),
                              },
                              {
                                title: '胜利时修正',
                                dataIndex: 'winModifier',
                                key: 'winModifier',
                                width: '15%',
                                align: 'center',
                                render: (text) => (
                                  <span
                                    style={{
                                      color: text.startsWith('+') ? '#52c41a' : '#1890ff',
                                    }}
                                  >
                                    {text}
                                  </span>
                                ),
                              },
                              {
                                title: '描述',
                                dataIndex: 'description',
                                key: 'description',
                                width: '50%',
                                align: 'left',
                              },
                            ]}
                            pagination={false}
                            size="small"
                            bordered
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeMechanicsTab === '暗痕、为王之证赚取' && (
            <div id="expedition-rewards">
              <React.Suspense fallback={<Spin aria-label="加载单局奖励" />}>
                <ExpeditionRewards />
              </React.Suspense>
            </div>
          )}

          {activeMechanicsTab === '回血量计算器' && (
            <>
              <div className={styles.mechanicsGrid}>
                <div className={styles.mechanicPlain} id="recovery-calculator">
                  <div className={styles.cardContent}>
                    <div className={styles.cardTitleSection}>
                      <Title level={5} className={styles.mechanicCardTitle}>
                        <HeartTwoTone twoToneColor="#eb2f96" />
                        回血量计算器
                        <DataSourceTooltip
                          links={[
                            {
                              text: '【黑夜君临】圣杯瓶恢复、缓回、群回机制解析及常见误区',
                              url: 'https://www.bilibili.com/video/BV1M18jzQE9X',
                            },
                          ]}
                        />
                      </Title>
                    </div>
                    <div className={styles.cardBody}>
                      <RecoveryCalculator />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeMechanicsTab === '救人值' && (
            <div id="rescue-value">
              <React.Suspense fallback={<Spin aria-label="加载救人值" />}>
                <RescueView />
              </React.Suspense>
            </div>
          )}
          {activeMechanicsTab === '冲击力机制' && <ImpulseView />}
          {activeMechanicsTab === '仇恨机制' && <AggroView />}
        </div>

        <Panel className={`${styles.mechanicPanel} ${styles.discussion}`} id="comments-discussion">
          <div className={styles.cardContent}>
            <div className={styles.cardTitleSection}>
              <Title level={5} className={styles.mechanicCardTitle}>
                <MessageOutlined />
                评论与讨论(需登录github帐号)
              </Title>
            </div>
            <div className={styles.cardBody}>
              <GiscusComments />
            </div>
          </div>
        </Panel>
      </PageShell>
    );
  }

  // 其他功能保持原有的简单显示
  return (
    <div className={styles.mechanicsDevelopmentPlaceholder}>
      <Title level={3} className={styles.mechanicsDevelopmentTitle}>
        {functionName}
      </Title>
      <Text className={styles.mechanicsDevelopmentText}>此功能正在开发中...</Text>
    </div>
  );
};

export default GameMechanicsView;

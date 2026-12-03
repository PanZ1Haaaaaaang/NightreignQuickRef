import { useMemo, useState } from 'react';
import { Alert, Collapse, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ThunderboltTwoTone } from '@ant-design/icons';
import styles from './characterDataView.module.css';
import DataSourceTooltip from '@/components/DataSourceTooltip';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import CharacterStatLabel from '@/components/common/CharacterStatLabel';
import { CHARACTER_STATS } from '@/assets/icons/attributes';
import {
  convertNightfarerStats,
  findTeardropAffixes,
  getTeardropAffixChange,
  getTeardropAffixLevels,
  getTeardropAffixes,
  shortAffixName,
  TEARDROP_DATA,
} from '@/features/nightfarers/conversion';
import { getLipulaOption, getLipulaTradeLevels, LIPULA_OPTIONS } from '@/features/nightfarers/lipula';
import { findCharacterLevel, readNightfarerStats } from '@/features/nightfarers/levels';
import { useNightfarerLevels } from '@/features/nightfarers/useNightfarerLevel15';
import type { NightfarerStat, NightfarerStats, TeardropAffix } from '@/types';

const { Title, Text } = Typography;

const POSITIVE_COLOR = '#52c41a';
const NEGATIVE_COLOR = '#ff4d4f';

/** 修正后的一行属性 */
interface StatRow {
  key: string;
  attr: NightfarerStat | '合计';
  base: number;
  tradeBase?: number;
  value: number;
  diff: number;
  isTotal?: boolean;
}

const diffColor = (diff: number) => (diff > 0 ? POSITIVE_COLOR : diff < 0 ? NEGATIVE_COLOR : 'var(--color-text-3)');
const formatDiff = (diff: number) => (diff > 0 ? `+${diff}` : `${diff}`);

const affixSummary = (affix: TeardropAffix, level: number): string =>
  ([...Object.keys(affix.boost), ...Object.keys(affix.reduce)] as NightfarerStat[])
    .map((stat) => `${CHARACTER_STATS[stat].label}${formatDiff(getTeardropAffixChange(affix, stat, level))}`)
    .join('、');

const TeardropConversion: React.FC = () => {
  const data = TEARDROP_DATA;
  const attrs = data.attributes;
  const levelData = useNightfarerLevels();
  const [level, setLevel] = useState(data.meta.baseLevel);
  const isBaseLevel = level === data.meta.baseLevel;
  const levelsLoading = !isBaseLevel && !levelData;
  const characters = useMemo(
    () =>
      data.characters.map((item) => ({
        ...item,
        base: isBaseLevel
          ? (levelData?.level15.get(item.name)?.stats ?? item.base)
          : readNightfarerStats(findCharacterLevel(levelData?.levels[item.name], level)),
      })),
    [data.characters, isBaseLevel, level, levelData],
  );

  const [charName, setCharName] = useState(data.characters[0].name);
  const [affixA, setAffixA] = useState<string | undefined>(undefined);
  const [affixB, setAffixB] = useState<string | undefined>(undefined);
  const [lipulaKey, setLipulaKey] = useState<string | undefined>(undefined);
  const [growthTradeKey, setGrowthTradeKey] = useState(LIPULA_OPTIONS[0].key);
  const [affixGrowthName, setAffixGrowthName] = useState(data.characters[0].name);
  const [affixGrowthIndex, setAffixGrowthIndex] = useState(0);

  const character = characters.find((item) => item.name === charName) ?? characters[0];
  const lipula = getLipulaOption(lipulaKey, level);
  const growthTrade = getLipulaOption(growthTradeKey) ?? LIPULA_OPTIONS[0];
  const growthRows = useMemo(() => getLipulaTradeLevels(growthTrade), [growthTrade]);
  const growthAffixes = getTeardropAffixes(affixGrowthName);
  const growthAffix = growthAffixes[affixGrowthIndex];
  const affixGrowthRows = getTeardropAffixLevels(growthAffix);
  const selectedAffixes = findTeardropAffixes(character.affixes, [affixA, affixB]);
  const rows: StatRow[] = [];
  const { base } = character;
  if (base) {
    const result = convertNightfarerStats(base, selectedAffixes, lipula, level);
    for (const attr of attrs) {
      rows.push({
        key: attr,
        attr,
        base: base[attr],
        tradeBase: lipula?.stats[attr],
        value: result[attr],
        diff: result[attr] - base[attr],
      });
    }
    const baseTotal = attrs.reduce((sum, attr) => sum + base[attr], 0);
    const valueTotal = attrs.reduce((sum, attr) => sum + result[attr], 0);
    rows.push({
      key: 'total',
      attr: '合计',
      base: baseTotal,
      tradeBase: lipula && attrs.reduce((sum, attr) => sum + lipula.stats[attr], 0),
      value: valueTotal,
      diff: valueTotal - baseTotal,
      isTotal: true,
    });
  }

  const columns: ColumnsType<StatRow> = [
    {
      title: '能力点',
      dataIndex: 'attr',
      key: 'attr',
      width: 100,
      align: 'center',
      render: (attr: StatRow['attr'], row) => (
        <span style={{ fontWeight: row.isTotal ? 600 : 500, color: 'var(--color-text-1)' }}>
          {attr === '合计' ? attr : <CharacterStatLabel stat={attr} />}
        </span>
      ),
    },
    {
      title: `基础（Lv${level}）`,
      dataIndex: 'base',
      key: 'base',
      width: 110,
      align: 'center',
      render: (value: number, row) => (
        <span style={{ fontWeight: row.isTotal ? 600 : 500, color: 'var(--color-text-2)' }}>{value}</span>
      ),
    },
    {
      title: '交易预设',
      dataIndex: 'tradeBase',
      key: 'tradeBase',
      width: 100,
      align: 'center',
      hidden: !lipula,
    },
    {
      title: '修正后',
      dataIndex: 'value',
      key: 'value',
      width: 110,
      align: 'center',
      render: (value: number, row) => (
        <span style={{ fontWeight: 600, color: row.diff === 0 ? 'var(--color-text-1)' : diffColor(row.diff) }}>
          {value}
        </span>
      ),
    },
    {
      title: '较原基础',
      dataIndex: 'diff',
      key: 'diff',
      width: 90,
      align: 'center',
      render: (diff: number) =>
        diff === 0 ? (
          <span style={{ color: 'var(--color-text-3)' }}>—</span>
        ) : (
          <span style={{ color: diffColor(diff), fontWeight: 500 }}>{formatDiff(diff)}</span>
        ),
    },
  ];

  const handleCharacterChange = (name: typeof charName) => {
    setCharName(name);
    setAffixA(undefined);
    setAffixB(undefined);
  };

  // 参考对照表：每位角色的基础 / 单条词条 / 双词条叠加
  const referenceRows = useMemo(() => {
    const list: Array<
      { key: string; character: string; scene: string; total: number } & Record<string, string | number>
    > = [];
    characters.forEach((item) => {
      const { base } = item;
      if (!base) return;
      const scenes: Array<[string, NightfarerStats]> = [
        ['基础', base],
        ...item.affixes.map((affix): [string, NightfarerStats] => [
          shortAffixName(affix.name),
          convertNightfarerStats(base, [affix], undefined, level),
        ]),
        ['双词条叠加', convertNightfarerStats(base, item.affixes, undefined, level)],
      ];
      scenes.forEach(([scene, stats], index) => {
        const row: { key: string; character: string; scene: string; total: number } & Record<string, string | number> =
          {
            key: `${item.name}-${index}`,
            character: item.name,
            scene,
            total: attrs.reduce((sum, attr) => sum + (stats[attr] ?? 0), 0),
          };
        attrs.forEach((attr) => {
          row[attr] = stats[attr] ?? 0;
        });
        list.push(row);
      });
    });
    return list;
  }, [characters, attrs, level]);

  const characterOptions = data.characters.map((item) => ({
    value: item.name,
    label: <CharacterAvatar name={item.name} size={16} />,
  }));

  const levelColumn = {
    title: '等级',
    dataIndex: 'level',
    width: 70,
    align: 'center' as const,
    fixed: 'left' as const,
  };
  const abilityColumns = attrs.map((attr) => ({
    title: <CharacterStatLabel stat={attr} />,
    dataIndex: attr,
    key: attr,
    width: 86,
    align: 'center' as const,
  }));

  const referenceColumns: ColumnsType<Record<string, string | number>> = [
    {
      title: '角色',
      dataIndex: 'character',
      key: 'character',
      width: 90,
      align: 'center',
      fixed: 'left',
      render: (value: string) => (
        <span style={{ fontWeight: 600, color: 'var(--color-text-1)' }}>
          <CharacterAvatar name={value} size={36} stacked />
        </span>
      ),
      // 每位角色 4 行（基础 / 词条① / 词条② / 双词条），角色列合并显示
      onCell: (row) => ({ rowSpan: String(row.key).endsWith('-0') ? 4 : 0 }),
    },
    {
      title: '情况',
      dataIndex: 'scene',
      key: 'scene',
      width: 230,
      render: (value: string) => <span style={{ fontWeight: value === '双词条叠加' ? 600 : 400 }}>{value}</span>,
    },
    ...abilityColumns,
    {
      title: '合计',
      dataIndex: 'total',
      key: 'total',
      width: 70,
      align: 'center',
      render: (value: number) => <span style={{ fontWeight: 600 }}>{value}</span>,
    },
  ];

  return (
    <div className={`content-wrapper ${styles.cardItem}`} id="teardrop-conversion">
      <div className={styles.cardHeader}>
        <Title level={5} className="character-card-title">
          <ThunderboltTwoTone />
          泪滴转职（属性修正）
          <DataSourceTooltip
            links={[
              {
                text: '黑夜君临 泪滴转职属性修正一览（by 模组工艺）',
                url: 'https://www.bilibili.com/video/BV1EB2rBhERC',
              },
              {
                text: '渡夜者各等级属性点数一览（基础属性）',
                url: 'https://www.bilibili.com/video/BV1p5ThzfEy7',
              },
            ]}
          />
        </Title>
      </div>
      <div className={styles.cardBody}>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 12 }}
          title="遗物携带「【角色】提升…但降低…」的局外词条，等于该渡夜者「泪滴转职」"
          description={
            <span style={{ fontSize: 12 }}>
              同一角色的两条不同词条可叠加，词条增减值从 Lv{data.meta.affixMaxLevel} 起固定。
              启用利普拉的交易后，先套用当前等级的交易预设，再结算所选词条。能力点最低为 0。
            </span>
          }
        />

        <div className={styles.teardropControls}>
          <div className={styles.teardropRow}>
            <span className={styles.teardropLabel}>渡夜者</span>
            <Select
              value={charName}
              onChange={handleCharacterChange}
              style={{ width: 180 }}
              options={characterOptions}
            />
          </div>

          <div className={styles.teardropRow}>
            <span className={styles.teardropLabel}>等级</span>
            <Select
              aria-label="转职等级"
              value={level}
              onChange={setLevel}
              style={{ width: 100 }}
              options={Array.from({ length: data.meta.baseLevel }, (_, index) => ({
                value: index + 1,
                label: `Lv${index + 1}`,
              }))}
            />
          </div>

          <div className={styles.teardropRow}>
            <span className={styles.teardropLabel}>泪滴转职词条</span>
            <Space wrap>
              <Select
                value={affixA}
                onChange={setAffixA}
                allowClear
                placeholder="词条①（不装备）"
                style={{ width: 320, maxWidth: '100%' }}
                options={character.affixes.map((affix) => ({
                  value: affix.entryId,
                  label: shortAffixName(affix.name),
                  disabled: affix.entryId === affixB,
                }))}
              />
              <Select
                value={affixB}
                onChange={setAffixB}
                allowClear
                placeholder="词条②（不装备）"
                style={{ width: 320, maxWidth: '100%' }}
                options={character.affixes.map((affix) => ({
                  value: affix.entryId,
                  label: shortAffixName(affix.name),
                  disabled: affix.entryId === affixA,
                }))}
              />
            </Space>
          </div>

          <div className={styles.teardropRow}>
            <span className={styles.teardropLabel}>利普拉的交易</span>
            <Select
              value={lipulaKey}
              onChange={(value) => setLipulaKey(value)}
              allowClear
              placeholder="不启用"
              style={{ width: 320, maxWidth: '100%' }}
              options={LIPULA_OPTIONS.map((option) => ({
                value: option.key,
                label: `${option.name}（${option.desire}）`,
              }))}
            />
          </div>

          {(lipula || selectedAffixes.length > 0) && (
            <div className={styles.teardropDetail}>
              {lipula && (
                <div>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    当前使用「{lipula.name}」的交易预设作为基础属性。
                  </Text>
                </div>
              )}
              {selectedAffixes.map((affix) => (
                <div key={affix.entryId}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {shortAffixName(affix.name)} —— Lv{level} {affixSummary(affix, level)}
                  </Text>
                </div>
              ))}
            </div>
          )}
        </div>

        <Table<StatRow>
          className={styles.teardropResult}
          dataSource={rows}
          columns={columns}
          pagination={false}
          size="small"
          bordered
          loading={levelsLoading}
          locale={{ emptyText: '该渡夜者的等级数据暂不可用' }}
          scroll={{ x: lipula ? 510 : 410 }}
          style={{ maxWidth: 520 }}
          rowClassName={(row) => (row.isTotal ? 'table-row-even' : '')}
        />

        <div style={{ marginTop: 8, fontSize: 12, color: 'var(--color-text-3)' }}>
          词条增减值取自局外词条解包，基础属性与「基础属性与等级成长」一致。 复仇者 Lv{data.meta.baseLevel}{' '}
          生命力按解包取 35，模组工艺资料图为 34。
        </div>

        <Collapse
          style={{ marginTop: 16 }}
          items={[
            {
              key: 'reference',
              label: '全部角色对照表（基础 / 单条词条 / 双词条叠加）',
              children: (
                <Table
                  title={() => `Lv${level} 能力点`}
                  dataSource={referenceRows}
                  columns={referenceColumns}
                  pagination={false}
                  size="small"
                  bordered
                  loading={levelsLoading}
                  locale={{ emptyText: '该等级的角色数据暂不可用' }}
                  scroll={{ x: 'max-content' }}
                  style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}
                />
              ),
            },
            {
              key: 'lipula-growth',
              label: '利普拉的交易（Lv1–15 点数明细）',
              children: (
                <>
                  <div className={styles.teardropRow} style={{ marginBottom: 12 }}>
                    <span className={styles.teardropLabel}>交易选项</span>
                    <Select
                      aria-label="查看交易逐级点数"
                      value={growthTradeKey}
                      onChange={setGrowthTradeKey}
                      style={{ width: 160 }}
                      options={LIPULA_OPTIONS.map(({ key, name }) => ({ value: key, label: name }))}
                    />
                  </div>
                  <Table
                    rowKey="level"
                    dataSource={growthRows}
                    columns={[levelColumn, ...abilityColumns]}
                    pagination={false}
                    size="small"
                    bordered
                    scroll={{ x: 'max-content' }}
                  />
                  <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
                    表中为叠加遗物词条前的交易预设。Lv1、Lv2、Lv12、Lv15 来自 Smithbox 导出的
                    HeroStatusParam，其余等级按游戏规则插值。
                  </Text>
                </>
              ),
            },
            {
              key: 'affix-growth',
              label: '渡夜者泪滴转职词条（Lv1–15 点数明细）',
              children: (
                <>
                  <div className={styles.teardropRow} style={{ marginBottom: 12 }}>
                    <Select
                      aria-label="选择渡夜者"
                      value={affixGrowthName}
                      onChange={(name) => {
                        setAffixGrowthName(name);
                        setAffixGrowthIndex(0);
                      }}
                      style={{ width: 160 }}
                      options={characterOptions}
                    />
                    <Select
                      aria-label="查看词条逐级点数"
                      value={affixGrowthIndex}
                      onChange={setAffixGrowthIndex}
                      style={{ width: 320, maxWidth: '100%' }}
                      options={growthAffixes.map((affix, index) => ({
                        value: index,
                        label: shortAffixName(affix.name),
                      }))}
                    />
                  </div>
                  <Table
                    className={styles.teardropResult}
                    rowKey="level"
                    dataSource={affixGrowthRows}
                    columns={[
                      levelColumn,
                      ...abilityColumns
                        .filter(({ dataIndex }) => growthAffix.boost[dataIndex] || growthAffix.reduce[dataIndex])
                        .map((column) => ({
                          ...column,
                          render: (value: number) => (
                            <span style={{ color: diffColor(value) }}>{formatDiff(value)}</span>
                          ),
                        })),
                    ]}
                    pagination={false}
                    size="small"
                    bordered
                    scroll={{ x: 'max-content' }}
                    style={{ maxWidth: 520 }}
                  />
                  <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
                    表中为单条遗物词条带来的能力点增减。Lv1 和 Lv12 取自 HeroStatusParam，中间等级按游戏规则插值，Lv12
                    起增减值固定。
                  </Text>
                </>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
};

export default TeardropConversion;

import { useMemo, useState, type ReactNode } from 'react';
import { Drawer, Empty, Select, Switch, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EyeOutlined, RightOutlined } from '@ant-design/icons';
import CustomPagination from '@/components/CustomPagination';
import FilterBar from '@/components/common/FilterBar';
import { EXTRA_POWER_MAP } from '@/config/dataSourceConfig';
import { DEFAULT_TABLE_PAGE_SIZE, MIN_PAGINATED_ROWS } from '@/config/tablePagination';
import type { TerrainKey } from '@/config/terrainConfig';
import chestDropPoolsJson from '@/data/zh-CN/chest-drop-pools.json';
import { usePagination } from '@/hooks/usePagination';
import type { ChestDropEntry, ChestDropOutcome, ChestDropPoolsData, ChestDropVariant, ChestKind } from '@/types';
import { DISCOVERY_BASE } from './discoveryConfig';
import { TERRAIN_OPTIONS } from './terrainConfig';
import styles from './dropPoolView.module.css';

const { Text } = Typography;
const DATA = chestDropPoolsJson as ChestDropPoolsData;
const CATEGORY_LABELS: Record<ChestKind, string> = { iron: '铁制宝箱', wood: '木制宝箱', wagon: '马车宝箱' };
const CATEGORIES = [
  { label: '全部', value: 'all' },
  ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
];
const CHEST_TERRAIN_OPTIONS: { label: string; value: TerrainKey | 'all' }[] = [
  { label: '全部地形', value: 'all' },
  ...TERRAIN_OPTIONS,
];
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 3 }).format;
const cardPercent = new Intl.NumberFormat('zh-CN', {
  style: 'percent',
  maximumFractionDigits: 2,
}).format;
const KEY_ID = 8000;
const KEY_NAME = '石剑钥匙';
const CURSED_NAME = '红色武器';
const ITEM_NAMES: Record<string, string> = { [KEY_ID]: KEY_NAME, 1290: '星光碎片', 10101: '锻造石【２】' };

const outcomeChance = ({ itemId, kind, name }: ChestDropOutcome, outcome: number | string) => {
  const pool = DATA.itemPools[itemId];
  if (outcome === CURSED_NAME) {
    if (kind === 'cursed') return 1;
    return pool?.cursedWeight ? pool.cursedWeight / pool.totalWeight : 0;
  }
  if (typeof outcome === 'string') return name === outcome ? 1 : 0;
  if (itemId === outcome) return 1;
  return pool ? (pool.itemWeights[outcome] ?? 0) / pool.totalWeight : 0;
};

const getRollIds = (
  { rollIds, deepNightRollIds }: Pick<ChestDropVariant, 'rollIds' | 'deepNightRollIds'>,
  deepNight: boolean,
) => (deepNight ? (deepNightRollIds ?? rollIds) : rollIds);

const variantSearchText = (variant: ChestDropVariant, deepNight: boolean) =>
  [
    variant.label,
    variant.layout,
    ...getRollIds(variant, deepNight),
    ...(variant.equivalentSources ?? []).flatMap((source) => [source.label, ...getRollIds(source, deepNight)]),
  ]
    .join(' ')
    .toLowerCase();

const indexChestEntry = (entry: ChestDropEntry, deepNight: boolean) => {
  const outcomes = entry.variants.flatMap((variant) => getRollIds(variant, deepNight).flatMap((id) => DATA.rolls[id]));
  return {
    entry,
    hasGold: outcomes.some(({ kind }) => kind === 'gold'),
    searchText: [
      entry.name,
      ...entry.variants.map((variant) => variantSearchText(variant, deepNight)),
      ...outcomes.flatMap((outcome) => [outcome.name, outcome.itemId]),
      ...outcomes.flatMap(({ itemId }) =>
        Object.keys(DATA.itemPools[itemId]?.itemWeights ?? {}).flatMap((id) => [ITEM_NAMES[id], id]),
      ),
      outcomes.some((row) => outcomeChance(row, CURSED_NAME) > 0) ? '红武 诅咒武器' : '',
    ]
      .join(' ')
      .toLowerCase(),
  };
};

interface ChestRollRow extends ChestDropOutcome {
  key: number;
  probability: number;
  baseProbability: number;
}

const chestRollRows = (id: number, discovery: number): ChestRollRow[] => {
  const outcomes = DATA.rolls[id];
  const weights = outcomes.map(({ weight, luck }) => weight * (luck ? discovery / DISCOVERY_BASE : 1));
  const total = weights.reduce((sum, value) => sum + value, 0);
  const baseTotal = outcomes.reduce((sum, outcome) => sum + outcome.weight, 0);
  return outcomes.map((outcome, key) => ({
    ...outcome,
    key,
    probability: weights[key] / total,
    baseProbability: outcome.weight / baseTotal,
  }));
};

const chestProbability = (
  rolls: ChestRollRow[][],
  outcome: number | string,
  field: 'probability' | 'baseProbability' = 'probability',
) =>
  1 -
  rolls.reduce((noDrop, rows) => {
    const rollChance = rows.reduce((sum, row) => sum + row[field] * outcomeChance(row, outcome), 0);
    return noDrop * (1 - rollChance);
  }, 1);

const chestCardSummary = ({ summary, variants }: ChestDropEntry, discovery: number, deepNight: boolean) => {
  const rollsByVariant = variants.map((variant) =>
    getRollIds(variant, deepNight).map((id) => chestRollRows(id, discovery)),
  );
  const resources = deepNight ? [...summary, { label: CURSED_NAME, outcome: CURSED_NAME }] : summary;
  return resources
    .flatMap(({ label, outcome, highLow, variantsWithRewardOnly }) => {
      const probabilities = rollsByVariant.map((rolls) => chestProbability(rolls, outcome));
      const rates = variantsWithRewardOnly ? probabilities.filter((rate) => rate > 0) : probabilities;
      if (!rates.length) return [];
      const highest = Math.max(...rates);
      if (outcome === CURSED_NAME && highest === 0) return [];
      const lowest = Math.min(...rates);
      const high = cardPercent(highest);
      const low = cardPercent(lowest);
      if (highLow) return `${label} · 高概率箱 ${high}／低概率箱 ${low}`;
      return `${label} ${low === high ? high : `${low}～${high}`}`;
    })
    .join('，');
};

const rollColumns: TableColumnsType<ChestRollRow> = [
  {
    title: '掉落',
    dataIndex: 'name',
    render: (value: string, row) => {
      const { itemId, luck, kind } = row;
      const pool = DATA.itemPools[itemId];
      return (
        <>
          {kind === 'gold' || kind === 'cursed' ? <Tag color={kind === 'gold' ? 'gold' : 'red'}>{value}</Tag> : value}
          {luck && <EyeOutlined aria-label="受观察力影响" className={styles.chestLuck} />}
          {itemId > 0 && (
            <Text type="secondary" className={styles.chestItemId}>
              {' '}
              {itemId}
            </Text>
          )}
          {pool &&
            Object.entries(pool.itemWeights).map(([id, weight]) => (
              <Text key={id} type="secondary" className={styles.chestPoolNote}>
                抽中此池后有 {percent(weight / pool.totalWeight)} 概率获得{ITEM_NAMES[id]}
              </Text>
            ))}
          {pool?.cursedWeight && (
            <Text type="secondary" className={styles.chestPoolNote}>
              抽中此池后有 {percent(pool.cursedWeight / pool.totalWeight)} 概率获得诅咒盾牌
            </Text>
          )}
        </>
      );
    },
  },
  {
    title: '数量',
    dataIndex: 'quantity',
    width: 62,
    align: 'center',
    render: (value: number, row) => (row.kind === 'empty' ? '—' : value),
  },
  {
    title: '概率',
    dataIndex: 'probability',
    width: 130,
    align: 'right',
    render: (value: number, { baseProbability }) => (
      <span>
        {value !== baseProbability && <Text type="secondary">{percent(baseProbability)} → </Text>}
        {percent(value)}
      </span>
    ),
  },
];

interface ChestDropPoolsProps {
  deepNight: boolean;
  modeAction: ReactNode;
  discovery: number;
  discoveryAction: ReactNode;
}

const ChestDropPools = ({ deepNight, modeAction, discovery, discoveryAction }: ChestDropPoolsProps) => {
  const [category, setCategory] = useState('all');
  const [terrain, setTerrain] = useState<TerrainKey | 'all'>('all');
  const [keyword, setKeyword] = useState('');
  const [goldOnly, setGoldOnly] = useState(false);
  const [pageSize, setPageSize] = useState(DEFAULT_TABLE_PAGE_SIZE);
  const [selected, setSelected] = useState<ChestDropEntry>();
  const [variantIndex, setVariantIndex] = useState(0);
  const search = keyword.trim().toLowerCase();
  const searchIndex = useMemo(
    () =>
      DATA.entries.flatMap((entry) => {
        const variants = terrain === 'all' ? entry.variants : entry.variants.filter((item) => item.terrain === terrain);
        return variants.length ? [indexChestEntry({ ...entry, variants }, deepNight)] : [];
      }),
    [terrain, deepNight],
  );
  const entries = searchIndex
    .filter(({ entry, hasGold }) => (category === 'all' || entry.kind === category) && (!goldOnly || hasGold))
    .map(({ entry, searchText }) => ({ entry, searchText, summary: chestCardSummary(entry, discovery, deepNight) }))
    .filter(({ searchText, summary }) => searchText.includes(search) || summary.toLowerCase().includes(search));
  const { currentPage, showPagination, onPageChange } = usePagination(
    entries.length,
    pageSize,
    JSON.stringify([deepNight, category, terrain, search, goldOnly]),
    MIN_PAGINATED_ROWS,
  );
  const offset = (currentPage - 1) * pageSize;
  const visibleEntries = showPagination ? entries.slice(offset, offset + pageSize) : entries;
  const variant = selected?.variants[variantIndex];
  const rollIds = variant ? getRollIds(variant, deepNight) : [];
  const rolls = rollIds.map((id) => chestRollRows(id, discovery));
  const baseKeyProbability = chestProbability(rolls, KEY_ID, 'baseProbability');
  const simulatedKeyProbability = chestProbability(rolls, KEY_ID);

  const openChest = (entry: ChestDropEntry) => {
    const match = entry.variants.findIndex((item) => variantSearchText(item, deepNight).includes(search));
    setSelected(entry);
    setVariantIndex(Math.max(0, match));
  };

  return (
    <section id="drop-pool-chests">
      <div className={styles.chestModeBar}>
        {modeAction}
        <span>卡片按当前观察力显示单箱至少获得一次所列掉落的概率。</span>
      </div>
      {deepNight && (
        <p className={styles.chestIntro}>
          深夜的红色武器概率包含诅咒盾牌。深度 3 起，隐藏夜王或地图信息缺失的对局中，部分宝箱可能改为掉落潜在能力球。{' '}
          <a href={EXTRA_POWER_MAP.url} target="_blank" rel="noreferrer">
            {EXTRA_POWER_MAP.title}
          </a>
        </p>
      )}
      <FilterBar
        options={CATEGORIES}
        value={category}
        onChange={setCategory}
        categoryLabel="宝箱类型"
        searchPlaceholder="搜索据点、强敌、物品或 ID"
        searchValue={keyword}
        onSearchChange={setKeyword}
        actions={
          <>
            <Select<TerrainKey | 'all'>
              aria-label="按特殊地形筛选"
              value={terrain}
              options={CHEST_TERRAIN_OPTIONS}
              onChange={setTerrain}
              style={{ width: 120 }}
            />
            <Switch
              aria-label="只看能出金"
              checked={goldOnly}
              onChange={setGoldOnly}
              checkedChildren="只看能出金"
              unCheckedChildren="全部品质"
            />
            {discoveryAction}
          </>
        }
        meta={`共 ${entries.length} 条宝箱记录`}
      />
      {visibleEntries.length > 0 ? (
        <ul className={styles.chestGrid} aria-label="宝箱列表">
          {visibleEntries.map(({ entry, summary }) => (
            <li key={entry.id}>
              <button
                type="button"
                className={styles.chestCard}
                data-chest-kind={entry.kind}
                aria-haspopup="dialog"
                onClick={() => openChest(entry)}
              >
                <span className={styles.chestCardHead}>
                  <span className={styles.chestCardIcon} aria-hidden />
                  <span>
                    <span className={styles.chestCardName}>{entry.name}</span>
                    {entry.count !== undefined && <span className={styles.chestCardCount}>每处{entry.count}个</span>}
                  </span>
                  <RightOutlined className={styles.chestCardArrow} aria-hidden />
                </span>
                <span className={styles.chestCardSummary}>{summary}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty description="没有匹配的宝箱" />
      )}
      {showPagination && (
        <CustomPagination
          ariaLabel="宝箱分页"
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={entries.length}
          onPageChange={onPageChange}
          onPageSizeChange={setPageSize}
        />
      )}

      <Drawer
        title={selected?.name}
        open={!!selected}
        onClose={() => setSelected(undefined)}
        size="min(580px, 100vw)"
        closable={{ placement: 'end', 'aria-label': '关闭宝箱详情' }}
      >
        {selected && variant && (
          <>
            {selected.variants.length > 1 && (
              <Select
                className={styles.chestVariant}
                styles={{ content: { whiteSpace: 'normal' } }}
                aria-label="据点与强敌"
                value={variantIndex}
                onChange={setVariantIndex}
                options={selected.variants.map(({ label }, value) => ({ label, value }))}
                optionRender={(option) => <span className={styles.chestVariantOption}>{option.label}</span>}
              />
            )}
            {variant.layout && <p className={styles.chestIntro}>据点规格 · {variant.layout}</p>}
            {variant.count !== undefined && <p className={styles.chestIntro}>此奖池对应 {variant.count} 个宝箱</p>}
            {selected.note && <p className={styles.chestIntro}>{selected.note}</p>}
            <p className={styles.chestIntro}>
              {deepNight && (variant.deepNightRollIds ? '深夜奖池 · ' : '深夜沿用普通奖池 · ')}
              观察力 {discovery} · <EyeOutlined aria-hidden /> 表示该结果的权重随观察力变化
            </p>
            {baseKeyProbability > 0 && (
              <p className={styles.chestKey}>
                单箱至少获得 1 把{KEY_NAME}{' '}
                <strong>
                  {percent(baseKeyProbability)}
                  {percent(baseKeyProbability) !== percent(simulatedKeyProbability) &&
                    ` → ${percent(simulatedKeyProbability)}`}
                </strong>
              </p>
            )}
            {rolls.map((rows, index) => (
              <Table
                key={rollIds[index]}
                title={() => (
                  <span>
                    第 {index + 1} 抽 <Text type="secondary">· {rollIds[index]}</Text>
                  </span>
                )}
                className={styles.chestRoll}
                columns={rollColumns}
                dataSource={rows}
                pagination={false}
                size="small"
                bordered
              />
            ))}
            <Text type="secondary">Smithbox 导出 · {variant.map} · ItemLotParam_map / ItemTableParam</Text>
            {variant.equivalentSources?.map((source) => (
              <div key={source.map}>
                <Text type="secondary">
                  {source.label} · {source.map} · {getRollIds(source, deepNight).join(' / ')}
                </Text>
              </div>
            ))}
          </>
        )}
      </Drawer>
    </section>
  );
};

export default ChestDropPools;

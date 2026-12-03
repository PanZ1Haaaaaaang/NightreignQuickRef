import { useState, type ReactNode } from 'react';
import { Drawer, Empty, Select, Switch, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EyeOutlined, RightOutlined } from '@ant-design/icons';
import CustomPagination from '@/components/CustomPagination';
import FilterBar from '@/components/common/FilterBar';
import { DEFAULT_TABLE_PAGE_SIZE, MIN_PAGINATED_ROWS } from '@/config/tablePagination';
import chestDropPoolsJson from '@/data/zh-CN/chest-drop-pools.json';
import { usePagination } from '@/hooks/usePagination';
import type { ChestDropEntry, ChestDropOutcome, ChestDropPoolsData, ChestDropVariant, ChestKind } from '@/types';
import { DISCOVERY_BASE } from './discoveryConfig';
import styles from './dropPoolView.module.css';

const { Text } = Typography;
const DATA = chestDropPoolsJson as ChestDropPoolsData;
const CATEGORY_LABELS: Record<ChestKind, string> = { iron: '铁制宝箱', wood: '木制宝箱', wagon: '马车宝箱' };
const CATEGORIES = [
  { label: '全部', value: 'all' },
  ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
];
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 3 }).format;
const KEY_ID = 8000;
const KEY_NAME = '石剑钥匙';

const keyChance = ({ itemId, kind }: ChestDropOutcome) => {
  if (kind === 'item' && itemId === KEY_ID) return 1;
  const weights = DATA.keyPools[itemId];
  return weights ? weights.keyWeight / weights.totalWeight : 0;
};

const outcomesOf = (entry: ChestDropEntry) =>
  entry.variants.flatMap(({ rollIds }) => rollIds.flatMap((id) => DATA.rolls[id]));

const variantSearchText = ({ label, layout, rollIds }: ChestDropVariant) =>
  [label, layout, ...rollIds].join(' ').toLowerCase();

const SEARCH_INDEX = DATA.entries.map((entry) => {
  const outcomes = outcomesOf(entry);
  return {
    entry,
    hasGold: outcomes.some(({ kind }) => kind === 'gold'),
    searchText: [
      entry.name,
      entry.summary,
      ...entry.variants.map(variantSearchText),
      ...outcomes.flatMap((outcome) => [outcome.name, outcome.itemId]),
      ...(outcomes.some(keyChance) ? [KEY_NAME, KEY_ID] : []),
    ]
      .join(' ')
      .toLowerCase(),
  };
});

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

const chestKeyProbability = (rolls: ChestRollRow[][], field: 'probability' | 'baseProbability') =>
  1 -
  rolls.reduce((noKey, rows) => {
    const rollKeyChance = rows.reduce((sum, row) => sum + row[field] * keyChance(row), 0);
    return noKey * (1 - rollKeyChance);
  }, 1);

const rollColumns: TableColumnsType<ChestRollRow> = [
  {
    title: '掉落',
    dataIndex: 'name',
    render: (value: string, row) => {
      const { itemId, luck, kind } = row;
      return (
        <>
          {kind === 'gold' ? <Tag color="gold">{value}</Tag> : value}
          {luck && <EyeOutlined aria-label="受观察力影响" className={styles.chestLuck} />}
          {itemId > 0 && (
            <Text type="secondary" className={styles.chestItemId}>
              {' '}
              {itemId}
            </Text>
          )}
          {DATA.keyPools[itemId] && (
            <Text type="secondary" className={styles.chestPoolNote}>
              抽中此池后有 {percent(keyChance(row))} 概率获得{KEY_NAME}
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

const ChestDropPools = ({ discovery, discoveryAction }: { discovery: number; discoveryAction: ReactNode }) => {
  const [category, setCategory] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [goldOnly, setGoldOnly] = useState(false);
  const [pageSize, setPageSize] = useState(DEFAULT_TABLE_PAGE_SIZE);
  const [selected, setSelected] = useState<ChestDropEntry>();
  const [variantIndex, setVariantIndex] = useState(0);
  const search = keyword.trim().toLowerCase();
  const entries = SEARCH_INDEX.filter(
    ({ entry, hasGold, searchText }) =>
      (category === 'all' || entry.kind === category) && (!goldOnly || hasGold) && searchText.includes(search),
  );
  const { currentPage, showPagination, onPageChange } = usePagination(
    entries.length,
    pageSize,
    JSON.stringify([category, search, goldOnly]),
    MIN_PAGINATED_ROWS,
  );
  const offset = (currentPage - 1) * pageSize;
  const visibleEntries = showPagination ? entries.slice(offset, offset + pageSize) : entries;
  const variant = selected?.variants[variantIndex];
  const rolls = variant?.rollIds.map((id) => chestRollRows(id, discovery)) ?? [];
  const baseKeyProbability = chestKeyProbability(rolls, 'baseProbability');
  const simulatedKeyProbability = chestKeyProbability(rolls, 'probability');

  const openChest = (entry: ChestDropEntry) => {
    const match = entry.variants.findIndex((item) => variantSearchText(item).includes(search));
    setSelected(entry);
    setVariantIndex(Math.max(0, match));
  };

  return (
    <section id="drop-pool-chests">
      <p className={styles.chestIntro}>卡片显示观察力 100 时的单箱掉落概率。点击卡片查看主奖池。</p>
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
          {visibleEntries.map(({ entry }) => (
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
                <span className={styles.chestCardSummary}>{entry.summary}</span>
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
            {selected.note && <p className={styles.chestIntro}>{selected.note}</p>}
            <p className={styles.chestIntro}>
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
                key={variant.rollIds[index]}
                title={() => (
                  <span>
                    第 {index + 1} 抽 <Text type="secondary">· {variant.rollIds[index]}</Text>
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
          </>
        )}
      </Drawer>
    </section>
  );
};

export default ChestDropPools;

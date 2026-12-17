import { useState } from 'react';
import { Alert, Card, Collapse, Empty, Flex, Input, Select, Tag, Typography } from 'antd';
import { EnvironmentOutlined } from '@ant-design/icons';
import CustomPagination from '@/components/CustomPagination';
import { DEFAULT_TABLE_PAGE_SIZE } from '@/config/tablePagination';
import { TERRAIN_CONFIG, type TerrainKey } from '@/config/terrainConfig';
import enemyDropPools from '@/data/zh-CN/enemy-drop-pools.json';
import { usePagination } from '@/hooks/usePagination';
import WeaponName from '@/components/common/WeaponName';
import type { EnemyDropPoolsData, EnemyEquipmentRoll } from '@/types';
import { DISCOVERY_BASE, discoveryRollProbabilities } from './discoveryConfig';
import styles from './dropPoolView.module.css';

const { Text } = Typography;
const DATA = enemyDropPools as EnemyDropPoolsData;
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 }).format;
const RARITIES = {
  0: { label: '白色', color: undefined },
  1: { label: '蓝色', color: 'blue' },
  2: { label: '紫色', color: 'purple' },
  3: { label: '金色', color: 'gold' },
  red: { label: '红色', color: 'red' },
};

type SortOrder = 'default' | 'ascend' | 'descend';
const SORT_OPTIONS: { label: string; value: SortOrder }[] = [
  { label: '默认顺序', value: 'default' },
  { label: '敌人名称升序', value: 'ascend' },
  { label: '敌人名称降序', value: 'descend' },
];

const DropChance = ({ base, current }: { base: number; current: number }) => {
  const baseLabel = percent(base);
  const currentLabel = percent(current);
  return (
    <span className={styles.enemyDropChance}>
      {baseLabel !== currentLabel && <Text type="secondary">{baseLabel} → </Text>}
      <Text strong>{currentLabel}</Text>
    </span>
  );
};

const EquipmentRolls = ({
  rolls,
  discovery,
  showCursedVersion,
}: {
  rolls: EnemyEquipmentRoll[];
  discovery: number;
  showCursedVersion?: boolean;
}) => {
  const drawCount = rolls.reduce((total, { lotIds }) => total + lotIds.length, 0);

  return (
    <Flex vertical gap="small">
      {rolls.map(({ lotIds, outcomes }, index) => {
        const firstDraw = rolls.slice(0, index).reduce((total, roll) => total + roll.lotIds.length, 1);
        const lastDraw = firstDraw + lotIds.length - 1;
        const drawLabel = firstDraw === lastDraw ? `第 ${firstDraw} 件` : `第 ${firstDraw}～${lastDraw} 件（各抽一次）`;
        const slots = [
          ...outcomes.filter(({ itemId }) => itemId !== undefined),
          ...outcomes.filter(({ itemId }) => itemId === undefined),
        ];
        const base = discoveryRollProbabilities(slots, DISCOVERY_BASE);
        const current = discoveryRollProbabilities(slots, discovery);
        return (
          <div key={lotIds[0]} className={styles.enemyRoll}>
            {drawCount > 1 && <Text strong>{drawLabel}</Text>}
            <div className={styles.enemyRollBar} aria-hidden>
              {slots.map((outcome, index) => (
                <span
                  key={`${outcome.itemId ?? 'empty'}-${index}`}
                  data-rarity={outcome.itemId === undefined ? 'empty' : outcome.rarity}
                  style={{ flexGrow: current[index] }}
                />
              ))}
            </div>
            <ul className={styles.enemyDropOutcomes}>
              {slots.map((outcome, index) => {
                const rarity = outcome.itemId === undefined ? undefined : RARITIES[outcome.rarity];
                return (
                  <li key={`${outcome.itemId ?? 'empty'}-${index}`} className={styles.enemyDropOutcome}>
                    {outcome.itemId === undefined ? (
                      <Text type="secondary">空抽</Text>
                    ) : (
                      <Flex wrap align="center" gap={4}>
                        <Tag color={rarity?.color}>{outcome.pool ? outcome.name : rarity?.label}</Tag>
                        {!outcome.pool && <WeaponName name={outcome.name} />}
                        {showCursedVersion && outcome.cursedPoolItemId && <Tag color="red">有红色版</Tag>}
                      </Flex>
                    )}
                    <DropChance base={base[index]} current={current[index]} />
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </Flex>
  );
};

const entries = DATA.entries.map((entry) => {
  const placements = entry.sources.flatMap(({ placements }) => placements);
  const mapIds = [...new Set(placements.flatMap(({ mapIds }) => mapIds))];
  const locations = [...new Set(mapIds.map((id) => DATA.maps[id]))];
  const rolls = entry.rolls ?? [{ lotIds: [entry.id], outcomes: entry.outcomes }];
  const allRolls = [...rolls, ...(entry.mutatedRolls ?? [])];
  const lotIds = entry.rolls ? rolls.flatMap(({ lotIds }) => lotIds) : entry.sources.map(({ lotId }) => lotId);
  const searchText = [
    entry.enemy,
    ...(entry.aliases ?? []),
    ...placements.map(({ npcId }) => npcId),
    ...lotIds,
    ...mapIds,
    ...locations.map(({ label }) => label),
    ...allRolls.flatMap(({ lotIds, outcomes }) => [
      ...lotIds,
      ...outcomes.flatMap((outcome) => (outcome.itemId === undefined ? [] : [outcome.name, outcome.itemId])),
    ]),
  ]
    .join(' ')
    .toLowerCase();
  return { ...entry, rolls, locations, lotIds, searchText };
});

type EnemyEntry = (typeof entries)[number];

const GeneralMutationChance = ({ lotId, discovery }: { lotId: number; discovery: number }) => {
  const outcomes = DATA.mutationRolls[lotId];
  if (!outcomes) return null;

  const cursedIndex = outcomes.findIndex(({ poolId }) => poolId === DATA.meta.cursedPoolId);
  if (cursedIndex === -1) return null;

  const base = discoveryRollProbabilities(outcomes, DISCOVERY_BASE);
  const current = discoveryRollProbabilities(outcomes, discovery);
  return (
    <Flex wrap align="center" justify="space-between" gap="small" className={styles.enemyMutationChance}>
      <Text type="secondary">变异抽中诅咒池</Text>
      <DropChance base={base[cursedIndex]} current={current[cursedIndex]} />
    </Flex>
  );
};

const EnemyDropCard = ({
  entry,
  deepNight,
  discovery,
  terrain,
}: {
  entry: EnemyEntry;
  deepNight: boolean;
  discovery: number;
  terrain: TerrainKey | null;
}) => {
  const { enemy, locations, lotIds, rolls, mutatedRolls, mutationLotId } = entry;
  const visibleLocations = locations.filter((location) => !terrain || location.terrain === terrain);
  const locationLabel = [...new Set(visibleLocations.map(({ label }) => label))].join('、');
  const guaranteedCount = rolls
    .filter(({ outcomes }) => outcomes.every(({ itemId }) => itemId !== undefined))
    .reduce((total, roll) => total + roll.lotIds.length, 0);
  const showVariant = deepNight && mutatedRolls;

  return (
    <Card size="small" title={<h3 className={styles.enemyCardTitle}>{enemy}</h3>} className={styles.enemyDropCard}>
      <Flex vertical gap="small" className={styles.enemyDropBody}>
        <Flex align="start" gap={6} className={styles.enemyLocation}>
          <EnvironmentOutlined aria-hidden />
          <Text type="secondary">{locationLabel}</Text>
        </Flex>
        {guaranteedCount > 0 && (
          <Text strong>
            {showVariant && '未变异 · '}必掉 {guaranteedCount} 件
          </Text>
        )}
        <EquipmentRolls rolls={rolls} discovery={discovery} showCursedVersion={deepNight} />
        {showVariant && (
          <Collapse
            size="small"
            items={[
              {
                key: 'mutation',
                label: '变异掉落',
                children: <EquipmentRolls rolls={mutatedRolls} discovery={discovery} />,
              },
            ]}
          />
        )}
        <div className={styles.enemyDropCardFooter}>
          {deepNight && mutationLotId !== undefined && (
            <GeneralMutationChance lotId={mutationLotId} discovery={discovery} />
          )}
          <Text type="secondary" className={styles.enemyDropParam}>
            奖池 {lotIds.join(' / ')}
          </Text>
        </div>
      </Flex>
    </Card>
  );
};

interface EnemyDropPoolsProps {
  deepNight: boolean;
  discovery: number;
  terrain: TerrainKey | null;
  goldOnly: boolean;
}

const EnemyDropPools = ({ deepNight, discovery, terrain, goldOnly }: EnemyDropPoolsProps) => {
  const [keyword, setKeyword] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('default');
  const [pageSize, setPageSize] = useState(DEFAULT_TABLE_PAGE_SIZE);
  const search = keyword.trim().toLowerCase();
  const rows = entries.filter(
    ({ rolls, mutatedRolls, locations, searchText }) =>
      (!terrain || locations.some((location) => location.terrain === terrain)) &&
      (!goldOnly ||
        [...rolls, ...(deepNight ? (mutatedRolls ?? []) : [])].some(({ outcomes }) =>
          outcomes.some((outcome) => outcome.itemId !== undefined && outcome.rarity === 3),
        )) &&
      searchText.includes(search),
  );
  if (sortOrder !== 'default') {
    const direction = sortOrder === 'ascend' ? 1 : -1;
    rows.sort((a, b) => direction * a.enemy.localeCompare(b.enemy, 'zh-CN'));
  }
  const { currentPage, showPagination, onPageChange } = usePagination(
    rows.length,
    pageSize,
    JSON.stringify([deepNight, search, terrain, goldOnly, sortOrder]),
    pageSize + 1,
  );
  const offset = (currentPage - 1) * pageSize;
  const pageEntries = rows.slice(offset, offset + pageSize);

  return (
    <section id="drop-pool-enemies" aria-label="敌人掉落">
      <Flex wrap align="center" gap="middle" className={styles.potentialFilters}>
        <Input.Search
          allowClear
          aria-label="搜索敌人掉落"
          placeholder="搜索敌人、装备、区域或参数 ID"
          value={keyword}
          style={{ width: 270, maxWidth: '100%' }}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Select<SortOrder>
          aria-label="敌人掉落排序"
          options={SORT_OPTIONS}
          value={sortOrder}
          onChange={setSortOrder}
          style={{ width: 144, maxWidth: '100%' }}
        />
        <Text type="secondary">
          共 {rows.length} 组固定掉落{terrain && ` · ${TERRAIN_CONFIG.find(({ key }) => key === terrain)?.commonName}`}
        </Text>
      </Flex>
      {deepNight && !goldOnly && (
        <Alert type="info" showIcon title="变异小怪（通用奖池）必掉 1 件诅咒武器，品质为蓝色或红色。" />
      )}
      {pageEntries.length > 0 ? (
        <ul className={styles.chestGrid} aria-label="敌人掉落列表">
          {pageEntries.map((entry) => (
            <li key={entry.id}>
              <EnemyDropCard entry={entry} deepNight={deepNight} discovery={discovery} terrain={terrain} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty description={goldOnly ? '固定装备池中没有金色装备' : '没有匹配的敌人掉落'} />
      )}
      {showPagination && (
        <CustomPagination
          ariaLabel="敌人掉落分页"
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={rows.length}
          onPageChange={onPageChange}
          onPageSizeChange={setPageSize}
          itemUnit="组"
        />
      )}
    </section>
  );
};

export default EnemyDropPools;

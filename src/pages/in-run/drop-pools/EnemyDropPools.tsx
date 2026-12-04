import { useState } from 'react';
import { Flex, Input, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import PagedTable from '@/components/common/PagedTable';
import { TERRAIN_CONFIG, type TerrainKey } from '@/config/terrainConfig';
import enemyDropPools from '@/data/zh-CN/enemy-drop-pools.json';
import type { EnemyDropPoolsData } from '@/types';
import { DISCOVERY_BASE, discoveryRollProbabilities } from './discoveryConfig';
import styles from './dropPoolView.module.css';

const { Text } = Typography;
const DATA = enemyDropPools as EnemyDropPoolsData;
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 }).format;
const RARITIES = [
  { label: '白色' },
  { label: '蓝色', color: 'blue' },
  { label: '紫色', color: 'purple' },
  { label: '金色', color: 'gold' },
];

const entries = DATA.entries.map((entry) => {
  const placements = entry.sources.flatMap(({ placements }) => placements);
  const mapIds = [...new Set(placements.flatMap(({ mapIds }) => mapIds))];
  const locations = [...new Set(mapIds.map((id) => DATA.maps[id]))];
  const lotIds = entry.sources.map(({ lotId }) => lotId);
  const searchText = [
    entry.enemy,
    ...placements.map(({ npcId }) => npcId),
    ...lotIds,
    ...mapIds,
    ...locations.map(({ label }) => label),
    ...entry.outcomes.flatMap((outcome) => (outcome.itemId === undefined ? [] : [outcome.name, outcome.itemId])),
  ]
    .join(' ')
    .toLowerCase();
  return { ...entry, locations, lotIds, searchText };
});

const mutatedMobRow = { id: 'mutated-mobs', enemy: '变异小怪（红皮）' } as const;
type EnemyRow = (typeof entries)[number] | typeof mutatedMobRow;

interface EnemyDropPoolsProps {
  deepNight: boolean;
  discovery: number;
  terrain: TerrainKey | null;
  goldOnly: boolean;
}

const EnemyDropPools = ({ deepNight, discovery, terrain, goldOnly }: EnemyDropPoolsProps) => {
  const [keyword, setKeyword] = useState('');
  const search = keyword.trim().toLowerCase();
  const rows = entries.filter(
    ({ outcomes, locations, searchText }) =>
      (!terrain || locations.some((location) => location.terrain === terrain)) &&
      (!goldOnly || outcomes.some((outcome) => outcome.itemId !== undefined && outcome.rarity === 3)) &&
      searchText.includes(search),
  );
  const tableRows = deepNight && !goldOnly ? [mutatedMobRow, ...rows] : rows;
  const renderChance = (base: number, current: number) =>
    percent(base) === percent(current) ? (
      <Text strong>{percent(base)}</Text>
    ) : (
      <>
        <Text type="secondary">{percent(base)} → </Text>
        <Text strong>{percent(current)}</Text>
      </>
    );

  const columns: TableColumnsType<EnemyRow> = [
    {
      title: '敌人 / 区域',
      dataIndex: 'enemy',
      width: 145,
      sorter: (a, b, order) => {
        const priority = Number(b.id === mutatedMobRow.id) - Number(a.id === mutatedMobRow.id);
        if (priority) return order === 'descend' ? -priority : priority;
        return a.enemy.localeCompare(b.enemy, 'zh-CN');
      },
      render: (enemy: string, row) => {
        if (row.id === mutatedMobRow.id) {
          return (
            <Flex vertical gap={2}>
              <Text strong>{enemy}</Text>
              <Text type="secondary">直接掉落武器的小怪</Text>
            </Flex>
          );
        }
        const locations = row.locations.filter((location) => !terrain || location.terrain === terrain);
        return (
          <Flex vertical gap={2}>
            <Text strong>{enemy}</Text>
            <Text type="secondary">{[...new Set(locations.map(({ label }) => label))].join('、')}</Text>
            <Text type="secondary" className={styles.enemyDropParam}>
              {row.lotIds.join(' / ')}
            </Text>
          </Flex>
        );
      },
    },
    {
      title: deepNight ? '直接掉落（同抽）' : '固定装备池（同抽）',
      key: 'outcomes',
      render: (_, row) => {
        if (row.id === mutatedMobRow.id) {
          return (
            <Flex vertical gap={2}>
              <Text strong>100% 掉落 1 件诅咒武器</Text>
              <Text type="secondary">蓝色或红色品质</Text>
            </Flex>
          );
        }
        const { outcomes } = row;
        const base = discoveryRollProbabilities(outcomes, DISCOVERY_BASE);
        const current = discoveryRollProbabilities(outcomes, discovery);
        const emptyIndex = outcomes.findIndex(({ itemId }) => itemId === undefined);
        return (
          <Flex vertical gap={5}>
            {outcomes.map((outcome, index) => {
              if (outcome.itemId === undefined) return null;
              const rarity = RARITIES[outcome.rarity];
              return (
                <Flex key={outcome.itemId} wrap align="center" gap="small" className={styles.enemyDropOutcome}>
                  <Tag color={rarity.color}>{rarity.label}</Tag>
                  <Text>{outcome.name}</Text>
                  {renderChance(base[index], current[index])}
                  {deepNight && outcome.cursedPoolItemId && <Tag color="red">有红色版</Tag>}
                </Flex>
              );
            })}
            <Text type="secondary" className={styles.enemyDropParam}>
              空抽 {renderChance(base[emptyIndex], current[emptyIndex])}
            </Text>
          </Flex>
        );
      },
    },
  ];

  if (deepNight) {
    columns.push({
      title: '变异抽中诅咒池',
      key: 'mutation',
      width: 138,
      render: (_, row) => {
        if (row.id === mutatedMobRow.id) return <Text type="secondary">按敌人奖池</Text>;
        const outcomes = DATA.mutationRolls[row.mutationLotId];
        const cursedIndex = outcomes.findIndex(({ poolId }) => poolId === DATA.meta.cursedPoolId);
        const base = discoveryRollProbabilities(outcomes, DISCOVERY_BASE);
        const current = discoveryRollProbabilities(outcomes, discovery);
        return renderChance(base[cursedIndex], current[cursedIndex]);
      },
    });
  }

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
        <Text type="secondary">
          共 {rows.length} 组固定掉落{terrain && ` · ${TERRAIN_CONFIG.find(({ key }) => key === terrain)?.commonName}`}
        </Text>
      </Flex>
      <PagedTable
        bordered
        size="middle"
        className={styles.enemyDropTable}
        rowKey="id"
        columns={columns}
        dataSource={tableRows}
        contextKey={JSON.stringify([deepNight, search, terrain, goldOnly])}
        scroll={{ x: deepNight ? 490 : 335 }}
        locale={{ emptyText: goldOnly ? '固定装备池中没有金色装备' : '没有匹配的敌人掉落' }}
      />
    </section>
  );
};

export default EnemyDropPools;

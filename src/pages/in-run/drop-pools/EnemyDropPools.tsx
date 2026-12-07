import { useState } from 'react';
import { Flex, Input, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import PagedTable from '@/components/common/PagedTable';
import { TERRAIN_CONFIG, type TerrainKey } from '@/config/terrainConfig';
import enemyDropPools from '@/data/zh-CN/enemy-drop-pools.json';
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

const renderChance = (base: number, current: number) =>
  percent(base) === percent(current) ? (
    <Text strong>{percent(base)}</Text>
  ) : (
    <>
      <Text type="secondary">{percent(base)} → </Text>
      <Text strong>{percent(current)}</Text>
    </>
  );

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
        const base = discoveryRollProbabilities(outcomes, DISCOVERY_BASE);
        const current = discoveryRollProbabilities(outcomes, discovery);
        const emptyIndex = outcomes.findIndex(({ itemId }) => itemId === undefined);
        return (
          <Flex key={lotIds[0]} vertical gap={5}>
            {drawCount > 1 && <Text type="secondary">{drawLabel}</Text>}
            {outcomes.map((outcome, index) => {
              if (outcome.itemId === undefined) return null;
              const rarity = RARITIES[outcome.rarity];
              return (
                <Flex key={outcome.itemId} wrap align="center" gap="small" className={styles.enemyDropOutcome}>
                  <Tag color={rarity.color}>{outcome.pool ? outcome.name : rarity.label}</Tag>
                  {!outcome.pool && <Text>{outcome.name}</Text>}
                  {renderChance(base[index], current[index])}
                  {showCursedVersion && outcome.cursedPoolItemId && <Tag color="red">有红色版</Tag>}
                </Flex>
              );
            })}
            {emptyIndex !== -1 && (
              <Text type="secondary" className={styles.enemyDropParam}>
                空抽 {renderChance(base[emptyIndex], current[emptyIndex])}
              </Text>
            )}
          </Flex>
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
    ({ rolls, mutatedRolls, locations, searchText }) =>
      (!terrain || locations.some((location) => location.terrain === terrain)) &&
      (!goldOnly ||
        [...rolls, ...(deepNight ? (mutatedRolls ?? []) : [])].some(({ outcomes }) =>
          outcomes.some((outcome) => outcome.itemId !== undefined && outcome.rarity === 3),
        )) &&
      searchText.includes(search),
  );
  const tableRows = deepNight && !goldOnly ? [mutatedMobRow, ...rows] : rows;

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
              <Text type="secondary">使用通用奖池的小怪</Text>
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
      title: '直接掉落',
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
        const { rolls, mutatedRolls } = row;
        return (
          <Flex vertical gap="small">
            {mutatedRolls && (
              <Text strong>
                {deepNight && '未变异 · '}必掉 {rolls.reduce((total, { lotIds }) => total + lotIds.length, 0)} 件
              </Text>
            )}
            <EquipmentRolls rolls={rolls} discovery={discovery} showCursedVersion={deepNight} />
            {deepNight && mutatedRolls && (
              <>
                <Text strong>变异时</Text>
                <EquipmentRolls rolls={mutatedRolls} discovery={discovery} />
              </>
            )}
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
        if (row.mutationLotId === undefined) return <Text type="secondary">使用专用掉落</Text>;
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
        rowClassName={(row) => (row.id !== mutatedMobRow.id && row.mutatedRolls ? styles.dedicatedEnemyRow : '')}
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

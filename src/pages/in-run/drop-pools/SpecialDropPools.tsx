import { Card, Col, Collapse, Flex, Row, Tag, Typography } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import specialDropPools from '@/data/zh-CN/special-drop-pools.json';
import type { SpecialDropRoll } from '@/types';
import { DISCOVERY_BASE, discoveryRollProbabilities } from './discoveryConfig';
import styles from './dropPoolView.module.css';

const { Text } = Typography;
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 }).format;

const DropRolls = ({ rolls, discovery }: { rolls: SpecialDropRoll[]; discovery: number }) => (
  <Flex vertical gap="small">
    {rolls.map(({ id, label, outcomes }) => {
      const base = discoveryRollProbabilities(outcomes, DISCOVERY_BASE);
      const current = discoveryRollProbabilities(outcomes, discovery);
      return (
        <Flex key={id} vertical gap={4}>
          <Text type="secondary">{label}</Text>
          <Flex wrap gap="small">
            {outcomes.map(({ itemId, name, color, luck }, index) => (
              <Tag key={itemId} color={color} className={styles.specialDropTag}>
                {name} <strong>{percent(base[index])}</strong>
                {percent(base[index]) !== percent(current[index]) && (
                  <>
                    {' '}
                    → <strong>{percent(current[index])}</strong>
                  </>
                )}
                {luck && (
                  <>
                    {' '}
                    <EyeOutlined aria-label="权重受观察力影响" />
                  </>
                )}
              </Tag>
            ))}
          </Flex>
        </Flex>
      );
    })}
  </Flex>
);

const consumables = specialDropPools.dragonTail.consumables;
const consumableChances = discoveryRollProbabilities(consumables, DISCOVERY_BASE);

const SpecialDropPools = ({ discovery }: { discovery: number }) => (
  <section id="drop-pool-special" aria-label="特殊掉落">
    <Row gutter={[12, 12]}>
      <Col span={24}>
        <Card size="small" title="红灵">
          <Flex vertical gap={4}>
            <Text>联网时，其他对局中死亡的渡夜者可能留下红色幻影。调查红灵可拾取对方死亡时携带的装备。</Text>
            <Text type="secondary">有跨地图种子的拾取记录。种子匹配规则及道具的完整掉落范围仍待核实。</Text>
          </Flex>
        </Card>
      </Col>
      <Col xs={24} lg={12}>
        <Card size="small" title="可破坏石像" className={styles.specialDropCard}>
          <Flex vertical gap="middle">
            <Text>用能破坏地形的绝招或引大型敌人攻击裂缝石像。装备和锻造石各抽一次。</Text>
            {specialDropPools.statues.map(({ region, rolls }) => (
              <Flex key={region} vertical gap="small">
                <Text strong>{region}</Text>
                <DropRolls rolls={rolls} discovery={discovery} />
              </Flex>
            ))}
          </Flex>
        </Card>
      </Col>
      <Col xs={24} lg={12}>
        <Card size="small" title="贪食魔龙 · 断尾" className={styles.specialDropCard}>
          <Flex vertical gap="middle">
            <Text>切断尾巴即可拾取。必掉一件装备和一件道具，另有机会掉落第二件道具。</Text>
            <DropRolls rolls={specialDropPools.dragonTail.rolls} discovery={discovery} />
            <Collapse
              size="small"
              items={[
                {
                  key: 'consumables',
                  label: '道具池明细',
                  children: (
                    <Flex wrap gap="small">
                      {consumables.map(({ itemId, name }, index) => (
                        <Tag key={itemId} className={styles.specialDropTag}>
                          {name} {percent(consumableChances[index])}
                        </Tag>
                      ))}
                    </Flex>
                  ),
                },
              ]}
            />
          </Flex>
        </Card>
      </Col>
    </Row>
  </section>
);

export default SpecialDropPools;

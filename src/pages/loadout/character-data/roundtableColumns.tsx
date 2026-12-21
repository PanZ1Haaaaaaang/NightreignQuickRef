import { Space, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import executorUltimateArt from '@/assets/char/ExecutorUltimateArt.png';
import { revenantFamilyIconOf } from '@/assets/icons/revenantFamily';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import GameIcon from '@/components/common/GameIcon';
import StatusIcon from '@/components/common/StatusIcon';
import { getAbsorptionClass, getLocationColor, getResistanceClass } from '@/components/common/combatTablePresentation';
import styles from '@/components/common/combatTable.module.css';
import type { CharacterData } from '@/types';

const resistanceColumns = [
  { field: 'bleed', status: 'bleed', label: '出血' },
  { field: 'poison', status: 'poison', label: '中毒' },
  { field: 'scarletRot', status: 'scarletRot', label: '腐败' },
  { field: 'frost', status: 'frostbite', label: '冻伤' },
  { field: 'sleep', status: 'sleep', label: '睡眠' },
  { field: 'madness', status: 'madness', label: '发狂' },
  { field: 'deathBlight', status: 'deathBlight', label: '骤死' },
] as const;

export const characterColumns: ColumnsType<CharacterData> = [
  {
    title: '人物名称',
    dataIndex: 'name',
    key: 'name',
    width: 132,
    align: 'center',
    fixed: 'left',
    render: (name: string) => {
      const isBeast = name === '熔炉百相之兽';
      const portrait = isBeast ? executorUltimateArt : revenantFamilyIconOf(name);
      return (
        <strong>
          {portrait ? (
            <Space size={4} align="center">
              <GameIcon src={portrait} size={isBeast ? 18 : 24} alt={isBeast ? '执行者绝招' : ''} loading="lazy" />
              <span>{name}</span>
            </Space>
          ) : (
            <CharacterAvatar name={name} size={18} />
          )}
        </strong>
      );
    },
  },
  {
    title: '位置',
    dataIndex: 'location',
    key: 'location',
    width: 90,
    align: 'center',
    render: (text) => (
      <span className={styles.locationTag}>
        {text ? (
          <Tag color={getLocationColor(text)} style={{ marginInlineEnd: 2 }}>
            {text}
          </Tag>
        ) : null}
      </span>
    ),
  },
  {
    title: '攻击类别',
    children: [
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="standard" />
            <span>普通</span>
          </div>
        ),
        dataIndex: 'normal',
        key: 'normal',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="strike" />
            <span>打击</span>
          </div>
        ),
        dataIndex: 'strike',
        key: 'strike',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="slash" />
            <span>斩击</span>
          </div>
        ),
        dataIndex: 'slash',
        key: 'slash',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="pierce" />
            <span>突刺</span>
          </div>
        ),
        dataIndex: 'pierce',
        key: 'pierce',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
    ],
  },
  {
    title: '属性类别',
    width: 240,
    children: [
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="magic" />
            <span>魔力</span>
          </div>
        ),
        dataIndex: 'magic',
        key: 'magic',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="fire" />
            <span>火焰</span>
          </div>
        ),
        dataIndex: 'fire',
        key: 'fire',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="lightning" />
            <span>雷电</span>
          </div>
        ),
        dataIndex: 'lightning',
        key: 'lightning',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
      {
        title: (
          <div className={styles.damageTypeContainer}>
            <DamageTypeIcon type="holy" />
            <span>神圣</span>
          </div>
        ),
        dataIndex: 'holy',
        key: 'holy',
        width: 60,
        align: 'center',
        render: (value) => <span className={`${styles.resistanceValue} ${getAbsorptionClass(value)}`}>{value}</span>,
      },
    ],
  },
  {
    title: '抗性',
    children: resistanceColumns.map(({ field, status, label }) => ({
      title: (
        <div className={styles.resistanceTypeContainer}>
          <StatusIcon status={status} />
          <span>{label}</span>
        </div>
      ),
      dataIndex: field,
      key: field,
      width: 60,
      align: 'center',
      render: (value) => <span className={`${styles.resistanceValue} ${getResistanceClass(value)}`}>{value}</span>,
    })),
  },
  {
    title: '韧性',
    dataIndex: 'basePoise',
    key: 'basePoise',
    width: 60,
    align: 'center',
  },
];
